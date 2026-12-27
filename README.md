# Staffa

**OHM, set in stone.** A token on Base with an ETH reserve and a floor that only goes up.

Site: https://staffaohm.com

X: https://x.com/StaffaOHM

Chart: https://dexscreener.com/base/0x023527e5abe959be78b9c55e37bdc55208bdc5b8e98d1289f90c431547778a7d

What changed and when: [CHANGELOG.md](CHANGELOG.md)

Common questions: [FAQ.md](FAQ.md) · How staking works: [STAKING.md](STAKING.md) · What is next: [ROADMAP.md](ROADMAP.md) · Found a bug: [SECURITY.md](SECURITY.md)

**Status: live on Base since 25 December 2026.**

| | Address |
| --- | --- |
| STAFFA token | [`0xA27FCf47e2FBf82C342f10CE57De7dEE3C6bccCC`](https://basescan.org/token/0xA27FCf47e2FBf82C342f10CE57De7dEE3C6bccCC) |
| Reserve | [`0x6a2d2c538c01415D5785Cf29A22314dDb59033C9`](https://basescan.org/address/0x6a2d2c538c01415D5785Cf29A22314dDb59033C9) |

No other address is ours.

## How it works

STAFFA is a normal Clanker v5 token on Base. The supply is fixed at one billion and all of it starts in the public pool. We add one contract next to it: [`StaffaReserve.sol`](contracts/StaffaReserve.sol).

Buys pay a 2% fee and sells pay 2.4%, in ETH:

| Goes to | On a buy | On a sell |
| --- | --- | --- |
| Stakers, in ETH, every 8 hours | 0.375% | 0.475% |
| The reserve, which backs every token | 0.375% | 0.475% |
| The Staffa team | 0.75% | 0.95% |
| Clanker | 0.5% | 0.5% |

```
floor   = ETH in the reserve / tokens in circulation
redeem  = tokens burned × floor × 95%
```

OHM paid its stakers with new tokens. Staffa pays them with ETH that traders have already spent. No trading means no rewards.

## What the reserve contract can and cannot do

- It has no owner, no pause, no setting to change and no function to withdraw the reserve.
- It fetches its own fees from the Clanker escrow each time someone uses it.
- If Clanker stops paying, staking, unstaking, claiming and redeeming still work with the ETH already inside.
- A stake counts from the next epoch and is held until that epoch ends, so nobody can stake for one minute around a payment.
- Half of the fees left after Clanker go to this contract. After launch, the team gave the right to change that address to the contract itself, which has no function to use it.

**No outside firm has audited this contract.** We tested it ourselves, and you can run the same tests below.

## What is in this repository

| Path | What it is |
| --- | --- |
| `contracts/StaffaReserve.sol` | The reserve |
| `contracts/Mocks.sol` | Fake token, WETH, Clanker escrow and attackers, for the tests |
| `src/chain.js` | Every read and every transaction the app can make |
| `src/config.js` | Addresses and public RPC endpoints |
| `src/main.js`, `src/page.html` | App, simulator, docs |
| `src/scene.js` | The basalt columns, in plain WebGL2 |
| `src/sim.js` | The rules used by the simulator on the home page |
| `build.py` | Puts everything into one HTML file |

There is no server, no database, no analytics and no key. The app talks to Base from your browser.

## What the app can ask your wallet to sign

| Action | Calls |
| --- | --- |
| Buy | One swap in the Uniswap v4 pool, paid in ETH |
| Sell | Approve the exact amount, allow Uniswap for one hour, then one swap |
| Stake | Approve the exact amount, then `stake` |
| Redeem | Approve the exact amount, then `redeem`, which burns the tokens |
| Claim, unstake | `claim`, `unstake` |
| Collect fees | `collect`, which brings the fees waiting at Clanker into the reserve. Anyone can call it |

Each transaction is simulated before your wallet opens. Swaps allow 2% of price movement.

## What the app reads

Nothing comes from a server of ours. On every refresh the app asks Base for:

- the reserve, the circulating supply, the stake and the current epoch, with one call to `look` on the reserve contract
- the market price, from the Uniswap v4 pool
- the fees waiting for the reserve at the Clanker escrow
- the tokens held by the burn address

The floor, the share staked and the gap between price and floor are computed in your browser from these.

## Build

```sh
npm install
npm run build          # writes dist/index.html
```

It needs Node and Python 3.

## Test

```sh
npm test               # floor rules, then every hand-written call compared with viem
npm run test:contract  # the contract on a local chain, about ten minutes
npm run test:app       # the real page in Chromium, with a fake wallet and a fake RPC
```

The contract test covers fee splits, epochs, re-entry, forced ETH, a broken or hostile escrow, and 1,350 random moves. After each move it checks that the floor did not go down and that everyone can still be paid.

The last one needs `pip install playwright` and `playwright install chromium`.

## Risks

- At launch the floor is close to zero. Almost all of the price you pay has nothing under it.
- The market price can fall as low as the floor allows.
- The floor is in ETH. Its dollar value follows ETH.
- The contract has no owner, so nobody can step in if there is a bug. A bug could put the reserve and staked tokens at risk.

Only put in what you can afford to lose. Nothing here is financial advice.

## License

MIT
