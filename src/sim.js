/* The rules, as the docs state them. Amounts: ETH, and millions of STAFFA. Shares are for trading that is half buys, half sells. */
const Rules = {
  BUY: 0.02,
  SELL: 0.025,
  FEE: 0.0225,
  FLOOR: 0.004375,
  STAKERS: 0.004375,
  TEAM: 0.00875,
  CLANKER: 0.005,
  KEEP: 0.05,
  EPOCH: 28800,
};
class Reserve {
  constructor(o = {}) {
    Object.assign(this, { eth: 20, circ: 800, price: 0.1 }, o);
  }
  get floor() {
    return this.eth / this.circ;
  }
  get exit() {
    return this.floor * (1 - Rules.KEEP);
  }
  hold() {
    this.price < this.exit && (this.price = this.exit);
  }
  trade(vol, move = 0) {
    ((this.eth += vol * Rules.FLOOR), (this.price *= 1 + move), this.hold());
  }
  sell(drop) {
    ((this.price *= 1 - drop), this.hold());
  }
  redeem(m) {
    m = Math.min(m, this.circ - 1);
    const out = m * this.exit;
    return ((this.eth -= out), (this.circ -= m), this.hold(), out);
  }
}
typeof module < 'u' && (module.exports = { Reserve, Rules });
