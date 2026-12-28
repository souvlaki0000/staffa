# Changelog

Everything here can be checked on-chain. Times are UTC.

## 2026-12-28

- Burned tile in the app now shows the share of the total supply, not only the number of tokens.
- Roadmap: the next burn is set at 10% of the supply, next week.
- Stake tab: shows what the amount you type would have been paid over the last three epochs. Past payments, not a forecast.
- Your wallet: shows your share of the ETH set aside for stakers in the current epoch, updated as fees come in.
- Epoch history in the app: what one million staked tokens were paid at each 8-hour epoch since launch, and the total over the period. Read from `accAt` on the reserve contract, no server and no event scan.
- Second burn: 13,166,843 STAFFA sent to the burn address on 27 December. 63,052,405 burned in total, 6.3% of the supply. [Transaction](https://basescan.org/tx/0x905686dfb570bc1afe53131aca67bbf96c3feea230d8550420c916eacfad049c).

## 2026-12-27

- Added [ROADMAP.md](ROADMAP.md) and [SECURITY.md](SECURITY.md): what ships next, and how to report a bug.
- README: the Collect call and what the app reads from Base.
- Live stats in the app, read from Base on every refresh: tokens staked and their share of circulation, tokens burned, ETH set aside for stakers in the current epoch, and how far the market price sits above the floor.
- Collect button in the app. It shows the fees waiting at Clanker and lets anyone bring them into the reserve with one transaction. Until now this happened only when someone staked, claimed or redeemed.
- Brand kit: logo and banner in [brand/](brand/).
- Added a FAQ: [FAQ.md](FAQ.md). It answers the question we get most, how Staffa differs from other OHM forks, and what the floor does not do.
- More wallets on phones. When no wallet is found, the app now offers to open in MetaMask, Base App, Rainbow, Trust Wallet, Phantom or OKX Wallet. Live on staffaohm.com.
- Added a staking guide: [STAKING.md](STAKING.md). It follows the contract step by step: when a stake starts counting, when it gets paid, when it can leave.

## 2026-12-26

- DexScreener profile is live: logo, banner, site, docs and X.
  https://dexscreener.com/base/0x023527e5abe959be78b9c55e37bdc55208bdc5b8e98d1289f90c431547778a7d

## 2026-12-25

- STAFFA launched on Clanker v5, on Base. Buy fee 2%, sell fee 2.4%. Both are fixed.
- Reserve contract deployed:
  [`0x193bc1c7…ca822c`](https://basescan.org/tx/0x193bc1c70b1a902aec47ccf14f0c287f07bfe6dfec7bb3f2c0217e5491ca822c)
- Half of the fees Clanker leaves on each trade now go to the reserve:
  [`0xcf87f7c2…dabc50`](https://basescan.org/tx/0xcf87f7c2870abe5dc69671a44b9ec0c8bcab529be954373155d329e74fdabc50)
- That setting is locked. Nobody can point those fees anywhere else:
  [`0x3ebd645e…23a2d5`](https://basescan.org/tx/0x3ebd645e290e8aa9910e7860c9b29370c87908e6f279b78bc3660ebbd523a2d5)
- First burn: 49,875,362 STAFFA, 5% of the supply, sent to the dead address.
  [See the balance](https://basescan.org/token/0xA27FCf47e2FBf82C342f10CE57De7dEE3C6bccCC?a=0x000000000000000000000000000000000000dEaD)
- Site live at https://staffaohm.com

## Planned

- Verify the reserve contract on the block explorer.
- A button anyone can press to bring waiting fees into the reserve.
- A live stats page: ETH in the reserve, ETH paid to stakers, tokens burned.
- A weekly recap, with real numbers only.

The reserve has not been audited by an outside firm.
