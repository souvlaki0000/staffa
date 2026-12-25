// 400,000 random moves on the simulator rules: the floor must never go down.
const { Reserve, Rules } = require('../src/sim.js');
let worst = 0, moves = 0;
for (let run = 0; run < 400; run++) {
  const r = new Reserve({ eth: .5 + Math.random() * 60, circ: 100 + Math.random() * 900, price: Math.random() * .3 });
  r.hold();
  for (let i = 0; i < 1000; i++) {
    const before = r.floor, k = Math.random();
    if (k < .4) r.trade(Math.random() * 60, (Math.random() - .5) * .4);
    else if (k < .7) r.sell(Math.random() * .9);
    else r.redeem(Math.random() * r.circ * .5);
    worst = Math.min(worst, r.floor / before - 1); moves++;
  }
}
const parts = Rules.FLOOR + Rules.STAKERS + Rules.TEAM + Rules.CLANKER, fee = (Rules.BUY + Rules.SELL) / 2;
if (worst < -1e-9 || Math.abs(parts - fee) > 1e-12 || Math.abs(Rules.FEE - fee) > 1e-12) { console.error('FAILED', { worst, parts }); process.exit(1); }
console.log(`rules: ${moves} moves, the floor never went down, fee parts add up`);
