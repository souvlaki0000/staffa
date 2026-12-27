# Staking guide

How to stake STAFFA and get paid in ETH, step by step. Everything here is what the reserve contract does. Nothing more is promised.

## Before you start

- You need STAFFA and a little ETH on Base for gas.
- The only site is https://staffaohm.com. The token address is `0xA27FCf47e2FBf82C342f10CE57De7dEE3C6bccCC`.
- Nobody from the team will ever ask for your seed phrase.

## 1. Stake

Open the app, pick **Stake**, type an amount and confirm. Your wallet asks twice: once to approve that exact amount, once to stake it.

## 2. Wait for your first full epoch

An epoch lasts 8 hours. Epochs close at 00:00, 08:00 and 16:00 UTC.

A stake starts counting at the next epoch. If you stake at 10:00 UTC, you count from 16:00 UTC, and your first payout is calculated at 00:00 UTC.

## 3. Get paid

When an epoch closes, the reserve looks at the fees it received during that epoch:

- half is shared between stakers, by the size of their stake;
- half stays in the reserve and lifts the floor.

If nobody is staked when an epoch closes, the stakers' half goes to the reserve too.

Your share shows up in the app as ETH waiting for you. Press **Claim** to receive it. There is no deadline to claim.

## 4. Leave

You can unstake once the first full epoch after your latest stake is over. In the example above, that is from 00:00 UTC. Adding to your stake restarts that wait.

Unstaking gives you your STAFFA back. It does not sell or burn anything.

## What can go wrong

- **No trading, no rewards.** Payouts are a share of real fees. A quiet epoch pays close to nothing.
- **The floor is not the price.** It is the ETH in the reserve divided by the tokens in circulation, and today it is far below the market price.
- **The code is not audited by an outside firm.** It is public in `contracts/StaffaReserve.sol`. Only stake what you can afford to lose.
