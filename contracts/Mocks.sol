// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
contract Tok {
    string public name = "Test"; string public symbol = "TST"; uint8 public decimals = 18; uint256 public totalSupply = 1e27; uint256 public fee;
    mapping(address => uint256) public balanceOf; mapping(address => mapping(address => uint256)) public allowance;
    constructor(uint256 f) { balanceOf[msg.sender] = 1e27; fee = f; }
    function approve(address s, uint256 a) external returns (bool) { allowance[msg.sender][s] = a; return true; }
    function _t(address f, address t, uint256 a) internal { balanceOf[f] -= a; uint256 c = a * fee / 100; balanceOf[t] += a - c; balanceOf[address(1)] += c; }
    function transfer(address t, uint256 a) external returns (bool) { _t(msg.sender, t, a); return true; }
    function transferFrom(address f, address t, uint256 a) external returns (bool) { allowance[f][msg.sender] -= a; _t(f, t, a); return true; }
}
contract Weth {
    mapping(address => uint256) public balanceOf; uint256 public totalSupply;
    function deposit() external payable { balanceOf[msg.sender] += msg.value; totalSupply += msg.value; }
    function transfer(address t, uint256 a) external returns (bool) { balanceOf[msg.sender] -= a; balanceOf[t] += a; return true; }
    function transferFrom(address, address, uint256) external pure returns (bool) { return false; }
    function withdraw(uint256 a) external { balanceOf[msg.sender] -= a; totalSupply -= a; payable(msg.sender).transfer(a); }
}
interface IR { function redeem(uint256, uint256) external; function claim() external; function stake(uint256) external; }
contract Thief { // tries to come back in while it is being paid
    IR r; bool public tried; bool public got; constructor(IR _r, Tok t) { r = _r; t.approve(address(_r), type(uint256).max); }
    function go(uint256 a) external { r.redeem(a, 0); }
    receive() external payable { tried = true; try r.redeem(1e18, 0) { got = true; } catch {} try r.claim() { got = true; } catch {} }
}
contract Boom { constructor() payable {} function push(address payable t) external { selfdestruct(t); } }

contract Escrow { // mode 0: works like Clanker's, 1: refuses to pay, 2: burns all the gas, 3: even the view fails
    mapping(address => mapping(address => uint256)) private o; uint256 public mode;
    function set(uint256 m) external { mode = m; }
    function credit(address r) external payable { o[r][address(0)] += msg.value; }
    function owed(address r, address c) external view returns (uint256) { if (mode == 3) { while (true) {} } return o[r][c]; }
    function claimFor(address r, address c) external { if (mode == 1) revert("no"); if (mode == 2) { while (true) {} } uint256 a = o[r][c]; require(a > 0 && c == address(0), "nothing owed"); o[r][c] = 0; (bool k,) = r.call{value: a}(""); require(k, "pay"); }
}
