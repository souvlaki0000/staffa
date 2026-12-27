# FAQ

Short answers to the questions we get most. Every claim here can be checked in [contracts/](contracts/) or on-chain.

## How is Staffa different from other OHM forks?

1. **Stakers are paid in ETH, not in printed tokens.** The supply is fixed. Rewards are a share of real trading fees, paid every 8 hours.
2. **The floor can be taken.** Burn STAFFA and you leave with 95% of its share of the reserve, in ETH, with no queue. The other 5% stays and lifts the floor for everyone still in.
3. **The reserve has no admin.** No owner, no pause, no withdraw function. The fee split is fixed in the code.
4. **No APY headline.** If nobody trades, stakers earn nothing and the floor stays where it is.

## Is the floor the price?

No. The floor is the ETH in the reserve divided by the tokens in circulation. The market price can be far above it. If you buy at ten times the floor, nine tenths of what you pay has nothing under it.

## Where does the ETH in the reserve come from?

From trading fees. Buys pay 2%, sells pay 2.4%. Clanker keeps 0.5%. Half of the rest goes to the reserve contract, which splits it between stakers and the floor. The other half goes to the team.

## When do I get paid if I stake?

Epochs close at 00:00, 08:00 and 16:00 UTC. A stake starts counting at the next epoch and is paid when that epoch closes. See [STAKING.md](STAKING.md).

## Can the team take the ETH in the reserve?

No function in the contract lets anyone do that. The team is paid from its own share of the fees, outside the reserve.

## Is it audited?

No. We wrote the contract and no outside firm has reviewed it. The source is in this repository. Read it before you put money in.

## Does buying on the site differ from buying elsewhere?

No. The app trades against the same Clanker pool as any other front end.
