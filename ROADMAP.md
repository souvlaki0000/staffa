# Roadmap

What we plan to ship, in order. Dates are targets, not promises. When something ships it moves to [CHANGELOG.md](CHANGELOG.md).

The reserve contract is not on this list. It has no owner and cannot be changed. Everything here is about the app and the tools around it.

## This week

- **WalletConnect.** Connect any mobile wallet with a QR code, on top of the six direct links.
- **Verified source.** The reserve contract verified on the block explorer, so it can be read there without this repository.

## Shipped this week

- **Epoch history.** What stakers were paid, epoch by epoch, read from the contract. Live since 28 December.

## Next week

- **Burn 10% of the supply.** 100,000,000 STAFFA sent to the burn address, with the transaction posted. With the 63,052,405 already burned, that takes the total to 16.3% of the supply.

## After that

- **Team fees page.** What the team share of the fees brought in, and what was burned or spent.
- **Claim alerts.** A way to know when an epoch has closed and ETH is ready to claim.
- **Outside review.** A review of the reserve contract by someone who did not write it.

## Shipped

See [CHANGELOG.md](CHANGELOG.md).

## Not planned

- No new token, no migration, no second contract that holds the reserve.
- No rewards paid in STAFFA. Stakers are paid in ETH from trading fees, or not at all.
