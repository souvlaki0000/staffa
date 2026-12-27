# Security

The reserve contract has no owner. If it has a bug, nobody can pause it or patch it, so the sooner we know the better.

## If you find a problem

- **In the contract:** send a direct message to [@StaffaOHM](https://x.com/StaffaOHM) on X before you post it anywhere. Say what the problem is and how to reproduce it. We will answer and, if it is real, warn holders the same day.
- **In the app or the site:** open an issue on this repository, or send the same direct message.

Do not test on the live contract with other people's funds at risk. The test suite runs the contract on a local chain: `npm run test:contract`.

## What has been checked

- Our own tests: fee splits, epochs, re-entry, forced ETH, a broken or hostile fee escrow, and random sequences of moves. After each move the tests check that the floor did not go down and that everyone can still be paid.
- Every call the app encodes by hand is compared with viem: `npm test`.

## What has not

- No outside firm has audited the contract.
- The contract source is not yet verified on the block explorer. It is on the [roadmap](ROADMAP.md).

## What the team will never do

- Ask for your seed phrase or private key.
- Send you a link to "validate" or "migrate" your tokens.
- Announce a new contract address. The only addresses are in [README.md](README.md).
