// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function transferFrom(address, address, uint256) external returns (bool);
}

interface IWETH is IERC20 {
    function withdraw(uint256) external;
}

/// Clanker keeps the trading fees of every v5 token here until someone asks for them.
interface IFeeEscrow {
    function owed(address recipient, address currency) external view returns (uint256);
    function claimFor(address recipient, address currency) external;
}

/// @title StaffaReserve: an ETH reserve with a floor that only goes up.
/// @notice Any ETH or WETH that reaches this contract is split in two. Half is shared between stakers when the
///         8-hour epoch closes. Half stays in the reserve. A holder can burn tokens at any time for 95% of their
///         part of the reserve.
/// @dev    Fees are fetched from the Clanker escrow at every call, so nobody has to forward them.
///         There is no owner, no setting to change, no pause and no way to withdraw the reserve.
///         The token must have a fixed supply: the floor cannot hold if someone can mint.
contract StaffaReserve {
    IERC20 public immutable token;
    IWETH public immutable weth;
    IFeeEscrow public immutable escrow;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    uint256 public constant EPOCH = 8 hours;
    uint256 public constant PAY_BPS = 9_500; // a redemption pays 95% of the floor, 5% stays
    uint256 private constant ONE = 1e27;

    uint256 public reserve; // ETH behind the floor
    uint256 public pot; // ETH for stakers when this epoch closes
    uint256 public owed; // ETH already shared and not claimed yet

    uint256 public epoch; // number of the epoch in progress: timestamp / 8 hours
    uint256 public activeStake; // staked for the whole of this epoch
    uint256 public pendingStake; // staked during this epoch, counts from the next one
    uint256 public acc; // ETH per active token since the start, scaled by ONE
    mapping(uint256 => uint256) public accAt; // acc right after that epoch closed

    struct Staker {
        uint256 active;
        uint256 pending;
        uint256 since; // epoch of the latest stake
        uint256 paid; // acc already counted for `active`
        uint256 owed;
    }

    mapping(address => Staker) public stakers;

    uint256 private lock_ = 1;

    event Funded(uint256 amount, uint256 toReserve, uint256 toStakers);
    event Closed(uint256 indexed epoch, uint256 shared);
    event Staked(address indexed who, uint256 amount);
    event Unstaked(address indexed who, uint256 amount);
    event Claimed(address indexed who, uint256 amount);
    event Redeemed(address indexed who, uint256 burned, uint256 paid);

    modifier once() {
        require(lock_ == 1, "locked");
        lock_ = 2;
        _;
        lock_ = 1;
    }

    constructor(address _token, address _weth, address _escrow) {
        require(_token.code.length > 0 && _weth.code.length > 0 && _escrow.code.length > 0 && _token != _weth, "address");
        escrow = IFeeEscrow(_escrow);
        token = IERC20(_token);
        weth = IWETH(_weth);
        epoch = block.timestamp / EPOCH;
    }

    /// Plain ETH is accepted from anyone. It is counted at the next call.
    receive() external payable {}

    // ---------------------------------------------------------------- views

    /// Tokens that share the reserve. Burned tokens, and tokens sent here without being staked, are out for good.
    function circulating() public view returns (uint256) {
        uint256 idle = token.balanceOf(address(this)) - activeStake - pendingStake;
        return token.totalSupply() - token.balanceOf(DEAD) - idle;
    }

    function _quote(uint256 amount, uint256 circ) private view returns (uint256) {
        return circ == 0 ? 0 : amount * reserve / circ * PAY_BPS / 10_000;
    }

    // ---------------------------------------------------------------- anyone

    /// Closes the epoch if its time is up and brings in the fees that are waiting.
    /// This is the only call that fails if Clanker refuses to pay. The others carry on without the fees.
    function collect() external once {
        _sync();
        require(_waiting() == 0, "escrow");
    }

    /// The figures for the site, up to date for `who`. Meant for eth_call; sending it only does a collect.
    function look(address who) external once returns (uint256[10] memory r) {
        _sync();
        Staker storage s = _settle(who);
        r = [reserve, circulating(), pot, activeStake, pendingStake, s.active, s.pending, s.since, s.owed, epoch];
    }

    function stake(uint256 amount) external once {
        _sync();
        Staker storage s = _settle(msg.sender);
        uint256 before = token.balanceOf(address(this));
        require(token.transferFrom(msg.sender, address(this), amount), "transfer");
        uint256 got = token.balanceOf(address(this)) - before;
        require(got > 0, "zero");
        s.pending += got;
        s.since = epoch;
        pendingStake += got;
        emit Staked(msg.sender, got);
    }

    /// Open once the first full epoch after your latest stake is over.
    function unstake(uint256 amount) external once {
        _sync();
        Staker storage s = _settle(msg.sender);
        require(epoch >= s.since + 2, "held");
        require(amount > 0 && amount <= s.active, "amount");
        s.active -= amount;
        activeStake -= amount;
        require(token.transfer(msg.sender, amount), "transfer");
        emit Unstaked(msg.sender, amount);
    }

    function claim() external once {
        _sync();
        Staker storage s = _settle(msg.sender);
        uint256 amount = s.owed;
        require(amount > 0, "nothing");
        s.owed = 0;
        owed -= amount;
        _send(amount);
        emit Claimed(msg.sender, amount);
    }

    /// Burns tokens and pays 95% of their part of the reserve.
    function redeem(uint256 amount, uint256 minOut) external once {
        _sync();
        uint256 circ = circulating();
        uint256 before = token.balanceOf(DEAD);
        require(token.transferFrom(msg.sender, DEAD, amount), "transfer");
        uint256 burned = token.balanceOf(DEAD) - before;
        uint256 out = _quote(burned, circ);
        require(out > 0 && out >= minOut, "price");
        reserve -= out;
        _send(out);
        emit Redeemed(msg.sender, burned, out);
    }

    // ---------------------------------------------------------------- inside

    function _sync() private {
        uint256 current = block.timestamp / EPOCH;
        if (current != epoch) {
            uint256 shared = pot;
            if (shared > 0) {
                pot = 0;
                if (activeStake > 0) {
                    acc += shared * ONE / activeStake;
                    owed += shared;
                } else {
                    reserve += shared; // nobody to pay: the floor takes it
                    shared = 0;
                }
            }
            accAt[epoch] = acc;
            activeStake += pendingStake;
            pendingStake = 0;
            emit Closed(epoch, shared);
            epoch = current;
        }
        if (_waiting() > 0) try escrow.claimFor{gas: 500_000}(address(this), address(0)) {} catch {}
        uint256 wrapped = weth.balanceOf(address(this));
        if (wrapped > 0) weth.withdraw(wrapped);
        uint256 fresh = address(this).balance - reserve - pot - owed;
        if (fresh > 0) {
            uint256 half = fresh / 2;
            pot += half;
            reserve += fresh - half;
            emit Funded(fresh, fresh - half, half);
        }
    }

    /// Fees kept for this contract by Clanker, in ETH. A broken escrow counts as empty.
    function _waiting() private view returns (uint256 amount) {
        try escrow.owed{gas: 100_000}(address(this), address(0)) returns (uint256 a) {
            amount = a;
        } catch {}
    }

    function _settle(address who) private returns (Staker storage s) {
        s = stakers[who];
        if (s.active > 0) s.owed += s.active * (acc - s.paid) / ONE;
        if (s.pending > 0 && s.since < epoch) {
            s.owed += s.pending * (acc - accAt[s.since]) / ONE;
            s.active += s.pending;
            s.pending = 0;
        }
        s.paid = acc;
    }

    function _send(uint256 amount) private {
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "eth");
    }
}
