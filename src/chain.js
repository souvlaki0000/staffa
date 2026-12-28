/* Every read and every transaction the app can make, written by hand. No library. */
const Chain = (() => {
  const SEL = {
      look: '0xf826c035',
      stake: '0xa694fc3a',
      unstake: '0x2e17de78',
      claim: '0x4e71d92d',
      collect: '0xe5225381',
      owed: '0x28079e4a',
      accAt: '0xae79e69d',
      redeem: '0x7cbc2373',
      approve: '0x095ea7b3',
      allowance: '0xdd62ed3e',
      balanceOf: '0x70a08231',
      quote: '0xaa9d21cb',
      execute: '0x3593564c',
      slot0: '0xc815641c',
      permit: '0x87517c45',
      permitted: '0x927da105',
    },
    C = CONFIG,
    T = C.token,
    R = C.reserve,
    ZERO = '0x' + '0'.repeat(40),
    DEAD = '0x' + '0'.repeat(36) + 'dEaD',
    hex = (n) => '0x' + n.toString(16),
    w = (v) => (typeof v == 'string' ? v.toLowerCase().replace('0x', '') : BigInt(v).toString(16)).padStart(64, '0'),
    data = (f, ...a) => SEL[f] + a.map(w).join(''),
    words = (h) => (h.slice(2).match(/.{64}/g) || []).map((x) => BigInt('0x' + x));
  let wallet = null,
    me = null;
  const found = new Map();
  (addEventListener('eip6963:announceProvider', (e) => {
    found.set(e.detail.info.rdns || e.detail.info.uuid, e.detail);
  }),
    dispatchEvent(new Event('eip6963:requestProvider')));
  const key = () => [ZERO, T, 0, C.spacing, C.hook].map(w).join(''),
    bytes = (h) => w(h.length / 2) + h.padEnd(Math.ceil(h.length / 64) * 64, '0'),
    list = (l) => {
      let at = l.length * 32;
      const head = l.map((x) => {
        const o = w(at);
        return ((at += 32 + Math.ceil(x.length / 64) * 32), o);
      });
      return w(l.length) + head.join('') + l.map(bytes).join('');
    },
    asks = (buy, a) => SEL.quote + w(32) + key() + w(buy ? 1 : 0) + w(a) + w(256) + w(0);
  function swap(buy, a, min) {
    const one = w(32) + key() + w(buy ? 1 : 0) + w(a) + w(min) + w(288) + w(0),
      pay = w(buy ? ZERO : T) + w(a),
      take = w(buy ? T : ZERO) + w(min),
      acts = bytes('060c0f'),
      input = w(64) + w(64 + acts.length / 2) + acts + list([one, pay, take]),
      cmd = bytes('10');
    return SEL.execute + w(96) + w(96 + cmd.length / 2) + w(Math.floor(Date.now() / 1e3) + 1200) + cmd + list([input]);
  }
  const WHY = {
    held: 'Your stake is held until its first full epoch is over.',
    amount: 'That is more than you have staked.',
    nothing: 'There is nothing to claim yet.',
    price: 'The reserve moved. Try again.',
    transfer: 'The token transfer was refused.',
    eth: 'Your wallet refused the ETH.',
  };
  function reason(e) {
    const d =
        e && ((e.data && (e.data.data || (e.data.originalError && e.data.originalError.data) || e.data)) || (e.error && e.error.data)),
      s = typeof d == 'string' ? d : '';
    if (s.startsWith('0x08c379a0')) {
      const n = parseInt(s.slice(74, 138), 16);
      let t = '';
      for (let i = 0; i < n; i++) t += String.fromCharCode(parseInt(s.substr(138 + i * 2, 2), 16));
      return WHY[t] || t;
    }
    if (s.includes('8b063d73')) return 'The price moved. Try again.';
    if (e && e.code === 4001) return 'You cancelled it in your wallet.';
    const m = String((e && e.message) || e);
    for (const k in WHY) if (m.endsWith(': ' + k)) return WHY[k];
    return /insufficient funds/i.test(m)
      ? 'Not enough ETH on Base for this and the network fee.'
      : /revert/i.test(m)
        ? 'Base refused this transaction. Try a smaller amount.'
        : m.slice(0, 140);
  }
  async function post(body) {
    let last;
    for (const u of C.rpc)
      try {
        const j = await (
          await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        ).json();
        if (Array.isArray(body) !== Array.isArray(j)) throw new Error('Base is busy');
        return j;
      } catch (e) {
        last = e;
      }
    throw last;
  }
  const open = (j) => {
      if (j.error) throw Object.assign(new Error(j.error.message), { data: j.error.data });
      return j.result;
    },
    rpc = async (method, params) => open(await post({ jsonrpc: '2.0', id: 1, method, params })),
    many = async (l) => {
      const j = await post(l.map(([method, params], id) => ({ jsonrpc: '2.0', id, method, params })));
      return l.map((_, id) => open(j.find((x) => x.id === id) || { error: { message: 'Base is busy' } }));
    },
    ask = (to, d) => ['eth_call', [{ to, data: d }, 'latest']],
    wallets = () => {
      const l = [...found.values()].map((d) => ({ name: d.info.name, provider: d.provider }));
      return (!l.length && window.ethereum && l.push({ name: 'Browser wallet', provider: window.ethereum }), l);
    };
  async function connect(p) {
    if (
      ((wallet = p),
      (me = (await p.request({ method: 'eth_requestAccounts' }))[0]),
      parseInt(await p.request({ method: 'eth_chainId' }), 16) !== C.chain)
    )
      try {
        await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex(C.chain) }] });
      } catch (e) {
        if (e.code !== 4902 && !/unrecognized|not been added/i.test(e.message || '')) throw e;
        await p.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: hex(C.chain),
              chainName: 'Base',
              nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
              rpcUrls: [C.rpc[0]],
              blockExplorerUrls: [C.explorer],
            },
          ],
        });
      }
    return (
      p.on &&
        !p.__staffa &&
        ((p.__staffa = 1),
        p.on('accountsChanged', (x) => {
          ((me = x[0] || null), api.onchange && api.onchange());
        }),
        p.on('chainChanged', () => api.onchange && api.onchange())),
      me
    );
  }
  let fresh = 0;
  async function send(to, d, value = 0n) {
    if (parseInt(await wallet.request({ method: 'eth_chainId' }), 16) !== C.chain) throw new Error('Switch your wallet to Base first.');
    const tx = { from: me, to, data: d, value: hex(value) };
    for (;;)
      try {
        await rpc('eth_call', [tx, 'latest']);
        break;
      } catch (e) {
        if (Date.now() - fresh > 12e3) throw e;
        await new Promise((k) => setTimeout(k, 1500));
      }
    const h = await wallet.request({ method: 'eth_sendTransaction', params: [tx] });
    for (let i = 0; i < 90; i++) {
      const r = await rpc('eth_getTransactionReceipt', [h]).catch(() => null);
      if (r) {
        if (r.status !== '0x1') throw new Error('The transaction failed on Base.');
        return ((fresh = Date.now()), h);
      }
      await new Promise((k) => setTimeout(k, 1500));
    }
    throw new Error('Still waiting on Base. Check your wallet.');
  }
  async function allow(who, amount, say) {
    BigInt(await rpc(...ask(T, data('allowance', me, who)))) < amount &&
      (say('First, approve the exact amount in your wallet.'), await send(T, data('approve', who, amount)));
  }
  async function read() {
    const l = [ask(R, data('look', me || w(1))), ask(C.view, data('slot0', C.pool)), ask(C.escrow, data('owed', R, ZERO)), ask(T, data('balanceOf', DEAD))];
    me && l.push(ask(T, data('balanceOf', me)), ['eth_getBalance', [me, 'latest']]);
    const [k, s, o, b, t, e] = await many(l),
      v = words(k),
      root = Number(words(s)[0]) / 2 ** 96;
    return {
      reserve: v[0],
      circ: v[1],
      pot: v[2],
      active: v[3],
      pending: v[4],
      mine: v[5],
      wait: v[6],
      since: v[7],
      claim: v[8],
      epoch: v[9],
      waiting: words(o)[0] || 0n,
      burned: words(b)[0] || 0n,
      price: root ? 1e6 / (root * root) : 0,
      sta: BigInt(t || 0),
      eth: BigInt(e || 0),
    };
  }
  /* ETH paid per million staked tokens, for each closed epoch. accAt is the running total right after an epoch closed. */
  async function history(now, n = 21) {
    const last = Number(now) - 1,
      first = Math.max(C.start || 0, last - n + 1);
    if (last < first) return [];
    const ids = Array.from({ length: last - first + 2 }, (_, i) => first - 1 + i),
      got = (await many(ids.map((e) => ask(R, data('accAt', e))))).map((h) => words(h)[0] || 0n);
    for (let i = 1; i < got.length; i++) got[i] < got[i - 1] && (got[i] = got[i - 1]); // an epoch nobody touched keeps the last total
    return ids.slice(1).map((e, i) => ({ epoch: e, end: (e + 1) * 28800, paid: got[i + 1] - got[i] }));
  }
  const cut = (v) => (v * 98n) / 100n,
    api = {
      live: !!(T && R && C.pool),
      wallets,
      connect,
      read,
      history,
      reason,
      get me() {
        return me;
      },
      onchange: null,
      async quote(side, a) {
        return { out: words(await rpc(...ask(C.quoter, asks(side === 'buy', a))))[0] };
      },
      async buy(eth, say) {
        const { out } = await api.quote('buy', eth);
        return (say('Confirm the purchase in your wallet.'), send(C.router, swap(!0, eth, cut(out)), eth));
      },
      async sell(a, say) {
        await allow(C.permit2, a, say);
        const [have, until] = words(await rpc(...ask(C.permit2, data('permitted', me, T, C.router)))),
          now = Math.floor(Date.now() / 1e3);
        (have < a || Number(until) < now + 60) &&
          (say('Now let Uniswap use this amount, for one hour.'), await send(C.permit2, data('permit', T, C.router, a, now + 3600)));
        const { out } = await api.quote('sell', a);
        return (say('Confirm the sale in your wallet.'), send(C.router, swap(!1, a, cut(out))));
      },
      async stake(a, say) {
        return (await allow(R, a, say), say('Confirm the stake in your wallet.'), send(R, data('stake', a)));
      },
      async redeem(a, min, say) {
        return (await allow(R, a, say), say('Confirm the burn in your wallet.'), send(R, data('redeem', a, min)));
      },
      unstake: (a) => send(R, data('unstake', a)),
      claim: () => send(R, data('claim')),
      collect: () => send(R, data('collect')),
      _: { swap, asks },
    };
  return api;
})();
