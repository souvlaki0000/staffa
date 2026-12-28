/* Simulator, calculator, app, pages and intro. */
{
  let stone2 = function (g, x, base, w, top, seed, dim = 0) {
      const a = x + w * (0.26 + 0.12 * rnd(seed, 1)),
        b = x + w * (0.66 + 0.12 * rnd(seed, 2)),
        k = w * 0.2,
        r = x + w,
        y0 = top + k * 0.5,
        y1 = top + k * (1 + 0.25 * rnd(seed, 3)),
        y2 = top + k * (0.95 + 0.2 * rnd(seed, 4)),
        y3 = top + k * 0.42,
        face = (p, q2, yp, yq, c, d) => {
          const f2 = g.createLinearGradient(0, top, 0, base);
          (f2.addColorStop(0, c),
            f2.addColorStop(1, d),
            (g.fillStyle = f2),
            g.beginPath(),
            g.moveTo(p, yp),
            g.lineTo(q2, yq),
            g.lineTo(q2, base),
            g.lineTo(p, base),
            g.fill());
        };
      (face(x, a, y0, y1, '#7287ff', '#1c33f3'),
        face(a - 0.4, b, y1, y2, '#4a60ff', '#142bf0'),
        face(b - 0.4, r, y2, y3, '#0c1cb4', '#0a1fe0'),
        (g.strokeStyle = 'rgba(5,11,77,.32)'),
        (g.lineWidth = Math.max(0.7, w * 0.018)));
      let y = y1 + w * (0.5 + rnd(seed, 6)),
        i = 0;
      for (; y < base - 4 && i < 30; )
        (g.beginPath(),
          g.moveTo(x, y - k * 0.4),
          g.lineTo(a, y),
          g.lineTo(b, y - k * 0.03),
          g.lineTo(r, y - k * 0.5),
          g.stroke(),
          (y += w * (0.75 + rnd(seed, 9 + i) * 1.2)),
          i++);
      ((g.fillStyle = dim ? '#c3cdff' : '#fff'),
        g.beginPath(),
        g.moveTo(x, y0),
        g.lineTo(x + w * (0.24 + 0.1 * rnd(seed, 5)), top - k * 0.35),
        g.lineTo(x + w * 0.74, top - k * 0.45),
        g.lineTo(r, y3),
        g.lineTo(b, y2),
        g.lineTo(a, y1),
        g.fill());
    },
    pit2 = function () {
      const [g, w, h] = fit($('pit'));
      if (!w) return;
      const cols = w < 500 ? 12 : 20,
        cw = Math.min(w / cols, 58),
        show = hist.slice(-(Math.floor(w / cw) - 2)),
        base = h - 6,
        maxP = Math.max(...show.map((d) => d[1]), ...show.map((d) => d[0] * 1.45)),
        maxF = show[show.length - 1][0],
        lo = 0,
        Y = (v) => base - 14 - ((v - lo) / (maxP - lo)) * (h - 62);
      ((g.fillStyle = '#5165ff'),
        g.fillRect(0, base, w, 2),
        show.forEach((d, i) => {
          const last = i === show.length - 1,
            t = last ? base - (base - Y(d[0])) * grow : Y(d[0]);
          stone2(g, i * cw, base, cw - 1.5, t, hist.length - show.length + i, !last);
        }),
        (g.strokeStyle = '#ffd23f'),
        (g.lineWidth = 3),
        (g.lineJoin = 'round'),
        g.beginPath(),
        show.forEach((d, i) => {
          const x2 = i * cw + cw / 2,
            y2 = Y(d[1]);
          i ? g.lineTo(x2, y2) : g.moveTo(x2, y2);
        }),
        g.stroke());
      const L = show.length - 1,
        x = L * cw + cw / 2,
        y = Y(show[L][1]);
      ((g.fillStyle = '#ffd23f'), g.beginPath(), g.arc(x, y, 6, 0, 7), g.fill(), (g.font = '650 16px "Sofia Sans Variable",sans-serif'));
      const near = x + 60 > w;
      ((g.textAlign = near ? 'right' : 'left'), g.fillText('Price', near ? x - 12 : x + 13, y - 10));
      const fy = Y(maxF);
      x + cw < w - 34 && ((g.fillStyle = '#fff'), (g.textAlign = 'left'), g.fillText('Floor', x + cw / 2 + 10, Math.max(fy + 8, y + 12)));
    },
    move2 = function (name, f2) {
      const a = S.floor,
        p = S.price;
      (f2(), snap(), hist.length > 400 && (hist = hist.slice(-200)));
      const up = S.floor / a - 1;
      if (
        (($('said').textContent =
          `${name} Price ${pct(p, S.price)}. Floor ${up < 1e-9 ? 'unchanged' : pct(a, S.floor)}.${S.price <= S.exit * 1.0001 ? ' The price is resting on the reserve.' : ''}`),
        labFigures(),
        cancelAnimationFrame(anim),
        calm)
      ) {
        ((grow = 1), pit2());
        return;
      }
      const t0 = performance.now(),
        go = (t) => {
          const k = Math.min(1, (t - t0) / 480);
          ((grow = 1 - (1 - k) ** 4), pit2(), k < 1 && (anim = requestAnimationFrame(go)));
        };
      anim = requestAnimationFrame(go);
    },
    pay2 = function () {
      const v = +$('vol').value,
        vol = v === 0 ? 0 : Math.round(10 ** ((v / 100) * 3.4)) || 1,
        cut = +$('cut').value / 1e3,
        e = ((vol * Rules.STAKERS) / 3) * cut;
      (($('vol-o').textContent = n(vol, 0) + ' ETH'),
        ($('cut-o').textContent = n(cut * 100, 1) + '%'),
        ($('pay').textContent = e === 0 ? '0' : e >= 1 ? n(e, 2) : e >= 0.001 ? n(e, 4) : n(e, 5)),
        ($('pay-n').textContent = vol
          ? `${n(vol, 0)} ETH × 0.425% ÷ 3 epochs × ${n(cut * 100, 1)}%. If trading stops, so does this.`
          : 'Nobody trades, nobody gets paid.'));
      for (const i of ['vol', 'cut']) {
        const r = $(i);
        r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
      }
    },
    lines2 = function () {
      const a = units();
      if (!raw || !a) return [];
      const m = f(a, 24);
      if (tab === 'stake') {
        const s = raw.mine + raw.wait + a,
          all = raw.active + raw.pending + a;
        return [
          ['Your part of the stake', n((f(s) / f(all)) * 100, 2) + '%'],
          ['Counts from', at(raw.epoch + 1n)],
          ['Can leave from', at(raw.epoch + 2n)],
          ...(past && past.length ? [[`Paid on this amount, last ${Math.min(3, past.length)} epochs`, E(m * past.slice(-3).reduce((t, r) => t + Number(r.paid) / 1e21, 0))]] : []),
        ];
      }
      if (tab === 'redeem')
        return [
          ['You get', E(f(out95(a)))],
          ['Same amount at the market price', raw.price ? E(m * raw.price) : 'Unknown'],
          ['Your tokens', 'Burned for good'],
        ];
      if (!q) return [['Quote', 'Asking the pool…']];
      if (q.err) return [['Quote', q.err]];
      if (tab === 'buy') {
        const got = f(q.out, 24),
          back = got * floor() * 0.95;
        return [
          ['You get', M(got)],
          ['Fee, included', Rules.BUY * 100 + '%'],
          ['Redeemable today for', `${E(back)} (${n((back / f(a)) * 100, back / f(a) < 0.1 ? 1 : 0)}% of your price)`],
        ];
      }
      return [
        ['You get', E(f(q.out))],
        ['Fee, included', Rules.SELL * 100 + '%'],
        ['Burned in the reserve instead', E(f(out95(a)))],
      ];
    },
    app2 = function () {
      const T = TAB[tab];
      (($('tabs').innerHTML = Object.entries(TAB)
        .map(([k, v]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === tab}">${v.t}</button>`)
        .join('')),
        ($('lab').textContent = T.lab),
        ($('unit').textContent = T.unit));
      const big = (v) => (v ? n(v, v < 0.01 ? Math.min(12, 1 - Math.floor(Math.log10(v))) : v < 1 ? 4 : 2) : '0');
      if (
        (($('a-floor').textContent = raw ? big(floor()) : '–'),
        ($('a-price').textContent = raw ? big(raw.price) : '–'),
        ($('a-eth').textContent = raw ? big(f(raw.reserve)) : '–'),
        ($('s-staked').textContent = raw ? M(f(raw.active + raw.pending, 24)) : '–'),
        ($('s-staked-l').textContent = raw && raw.circ ? `Staked, ${n((Number(raw.active + raw.pending) / Number(raw.circ)) * 100, 1)}% of circulation` : 'Staked'),
        ($('s-burned').textContent = raw ? M(f(raw.burned, 24)) : '–'),
        ($('s-burned-l').textContent = raw ? `Burned for good, ${n(f(raw.burned, 24) / 10, 1)}% of supply` : 'Burned for good'),
        ($('s-pot').textContent = raw ? big(f(raw.pot)) : '–'),
        ($('s-ratio').textContent = raw && floor() ? n(raw.price / floor(), 0) + '×' : '–'),
        !live)
      ) {
        (($('amount').disabled = $('go').disabled = !0),
          ($('go').textContent = 'Opens at launch'),
          ($('max').hidden = $('acts').hidden = !0),
          ($('quote').innerHTML = ''),
          ($('wallet').innerHTML = ''));
        return;
      }
      const a = units(),
        max = raw && !off() ? T.max() : 0n,
        over = !off() && raw && a > max;
      (($('max').hidden = off() || !raw),
        ($('max').textContent = 'Max ' + n(f(max, T.d), T.d === 18 ? 4 : 2)),
        ($('quote').innerHTML = rows(lines2())),
        ($('go').textContent = off() ? 'Connect wallet' : over ? 'More than you have' : T.go),
        ($('go').disabled = busy || (!off() && (!raw || !a || over || (swaps() && (!q || !!q.err)) || (tab === 'redeem' && !out95(a))))),
        ($('acts').hidden = off() || !raw),
        ($('wallet').innerHTML =
          off() || !raw
            ? ''
            : rows([
                ['ETH', n(f(raw.eth), 4)],
                [SY, M(f(raw.sta, 24))],
                ['Staked', M(f(raw.mine + raw.wait, 24))],
                ...(held() ? [['Can leave from', at(raw.since + 2n)]] : []),
                ['ETH to claim', n(f(raw.claim), raw.claim && raw.claim < 10n ** 15n ? 8 : 4)],
                ['Address', Chain.me.slice(0, 6) + '…' + Chain.me.slice(-4)],
              ])),
        raw && (($('claim').disabled = busy || !raw.claim), ($('unstake').disabled = busy || !raw.mine || held())),
        ($('w-none').hidden = !off()),
        ($('a-epoch').textContent = raw ? `${E(f(raw.pot))} so far in this epoch for stakers.${raw.mine && raw.active ? ` Your share so far: ${E((f(raw.pot) * Number(raw.mine)) / Number(raw.active))}.` : ''}` : ''),
        ($('a-wait').textContent = raw ? (raw.waiting ? `${E(f(raw.waiting))} in fees are waiting at Clanker. Anyone can bring them into the reserve.` : 'No fees are waiting at Clanker right now.') : ''),
        raw && ($('collect').disabled = busy || !raw.waiting),
        ($('log').hidden = !log.length),
        ($('log').innerHTML = log
          .slice(0, 5)
          .map(
            (l) =>
              `<li><span>${esc(l[0])}</span><span><a href="${CONFIG.explorer}/tx/${esc(l[2])}" target="_blank" rel="noopener">${esc(l[1])}</a></span></li>`,
          )
          .join('')));
    },
    requote2 = function (wait = 350) {
      q = null;
      const my = ++qn;
      if ((clearTimeout(qt), app2(), !live || !swaps())) return;
      const a = units(),
        t = tab;
      a &&
        (qt = setTimeout(async () => {
          let r;
          try {
            r = await Chain.quote(t, a);
          } catch (e) {
            r = { err: Chain.reason(e) };
          }
          my === qn && ((q = r), app2());
        }, wait));
    },
    pick2 = function () {
      const l = Chain.wallets(),
        here = location.host + location.pathname,
        url = encodeURIComponent(location.origin + location.pathname);
      if (l.length === 1) return join(l[0].provider);
      (($('pick').hidden = !1),
        ($('pick').innerHTML = l.length
          ? '<p>Choose your wallet.</p>' +
            l.map((w, i) => `<button type="button" class="btn" data-w="${i}">${esc(w.name)}</button>`).join('')
          : `<p>No wallet found in this browser. On a phone, open this page inside your wallet.</p>${[
              ['MetaMask', 'https://metamask.app.link/dapp/' + here],
              ['Base App', 'https://go.cb-w.com/dapp?cb_url=' + url],
              ['Rainbow', 'https://rnbwapp.com/dapp?url=' + url],
              ['Trust Wallet', 'https://link.trustwallet.com/open_url?coin_id=8453&url=' + url],
              ['Phantom', 'https://phantom.app/ul/browse/' + url + '?ref=' + url],
              ['OKX Wallet', 'https://www.okx.com/download?deeplink=' + encodeURIComponent('okx://wallet/dapp/url?dappUrl=' + url)],
            ]
              .map(([n, h]) => `<a class="btn" href="${h}">Open in ${n}</a>`)
              .join('')}`),
        ($('pick').onclick = (e) => {
          const b = e.target.closest('[data-w]');
          b && join(l[b.dataset.w].provider);
        }));
    },
    shore2 = function () {
      const [g, w, h] = fit($('shore'));
      if (!w) return;
      const cw = Math.max(26, w / 44);
      for (let r = 0; r < 2; r++)
        for (let i = -1; i < w / cw + 1; i++) {
          const s = i * 3 + r * 101,
            k = (i * cw) / w,
            v = (0.24 + 0.5 * Math.sin(k * 5.2 + 1.1) ** 2 * (0.55 + 0.45 * k) + rnd(s, 8) * 0.2) * (r ? 0.55 : 1);
          stone2(g, i * cw + (r ? cw / 2 : 0), h, cw - 1, h - h * Math.min(0.9, v), s, !r);
        }
    },
    route2 = function () {
      const id = location.hash.slice(1),
        v = id === 'app' ? 'app' : id.startsWith('docs') ? 'docs' : 'home';
      for (const k of ['home', 'app', 'docs']) $('v-' + k).hidden = k !== v;
      (document.querySelectorAll('nav a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + v)),
        v !== 'home' && root.classList.contains('intro') && finish2());
      const t = id && id !== v && $(id);
      requestAnimationFrame(() => {
        (t ? t.scrollIntoView() : scrollTo({ top: 0, behavior: 'instant' }), v === 'home' && pit2(), shore2());
      });
    },
    sound2 = function () {
      try {
        au = new (window.AudioContext || window.webkitAudioContext)();
        const t = au.currentTime,
          out = au.createGain();
        ((out.gain.value = 0.8), out.connect(au.destination));
        const len = au.sampleRate * 3,
          nb = au.createBuffer(1, len, au.sampleRate),
          d = nb.getChannelData(0);
        let b = 0;
        for (let i = 0; i < len; i++) ((b = b * 0.97 + (Math.random() * 2 - 1) * 0.03), (d[i] = b * 6));
        const sea = au.createBufferSource(),
          f2 = au.createBiquadFilter(),
          g = au.createGain();
        ((sea.buffer = nb),
          (sea.loop = !0),
          (f2.type = 'lowpass'),
          f2.frequency.setValueAtTime(260, t),
          f2.frequency.linearRampToValueAtTime(900, t + 6.2),
          f2.frequency.linearRampToValueAtTime(300, t + 9.5),
          g.gain.setValueAtTime(0, t),
          g.gain.linearRampToValueAtTime(0.16, t + 0.8),
          g.gain.linearRampToValueAtTime(0.3, t + 6),
          g.gain.linearRampToValueAtTime(0, t + 11),
          sea.connect(f2).connect(g).connect(out),
          sea.start(t),
          sea.stop(t + 11.2));
        const knock = (at2, p, v) => {
          const o = au.createOscillator(),
            a = au.createGain();
          (o.frequency.setValueAtTime(p * 2.1, at2),
            o.frequency.exponentialRampToValueAtTime(p, at2 + 0.07),
            a.gain.setValueAtTime(0, at2),
            a.gain.linearRampToValueAtTime(v, at2 + 0.006),
            a.gain.exponentialRampToValueAtTime(8e-4, at2 + 0.34),
            o.connect(a).connect(out),
            o.start(at2),
            o.stop(at2 + 0.4));
          const s = au.createBufferSource(),
            h = au.createBiquadFilter(),
            k = au.createGain();
          ((s.buffer = nb),
            (h.type = 'bandpass'),
            (h.frequency.value = 900 + p * 9),
            (h.Q.value = 1.4),
            k.gain.setValueAtTime(v * 1.1, at2),
            k.gain.exponentialRampToValueAtTime(8e-4, at2 + 0.07),
            s.connect(h).connect(k).connect(out),
            s.start(at2, Math.random() * 2, 0.1));
        };
        for (let i = 0; i < 34; i++) knock(t + 0.6 + i * 0.073 + Math.random() * 0.03, 58 + rnd(i, 2) * 70, 0.1 + rnd(i, 5) * 0.12);
        for (let i = 0; i < 26; i++) knock(t + 5 + i * 0.11 + Math.random() * 0.05, 36 + rnd(i, 7) * 34, 0.14 + i * 0.006);
        [55, 82.5, 110, 165, 247.5].forEach((p, i) => {
          const o = au.createOscillator(),
            a = au.createGain();
          ((o.type = i > 2 ? 'sine' : 'triangle'),
            (o.frequency.value = p * (1 + (i - 2) * 0.0012)),
            a.gain.setValueAtTime(0, t + 4.4),
            a.gain.linearRampToValueAtTime(0.085 / (1 + i * 0.35), t + 7.9),
            a.gain.exponentialRampToValueAtTime(6e-4, t + 12.5),
            o.connect(a).connect(out),
            o.start(t + 4.4),
            o.stop(t + 12.6));
        });
      } catch {}
    },
    finish2 = function () {
      (root.classList.remove('intro', 'gate'), says.forEach(clearTimeout), (says = []), $('say').classList.remove('on'));
      try {
        sessionStorage.setItem('staffa-intro', '1');
      } catch {}
      if ((Scene.mode !== 'home' && Scene.home(), au)) {
        const a = au;
        ((au = null), setTimeout(() => a.close().catch(() => {}), 5e3));
      }
      requestAnimationFrame(() => {
        (pit2(), shore2());
      });
    },
    play2 = function () {
      (root.classList.add('intro'),
        root.classList.remove('gate'),
        sound2(),
        say('Staffa is an island made of columns.', 1500),
        say('', 4300),
        say('This one is made of fees.', 5e3),
        say('', 7700),
        Scene.intro(finish2));
    };
  var stone = stone2,
    pit = pit2,
    move = move2,
    pay = pay2,
    lines = lines2,
    app = app2,
    requote = requote2,
    pick = pick2,
    shore = shore2,
    route = route2,
    sound = sound2,
    finish = finish2,
    play = play2;
  const $ = (i) => document.getElementById(i),
    root = document.documentElement,
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    n = (v, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }),
    sig = (v) => (v === 0 ? '0' : v >= 100 ? n(v, 0) : v >= 1 ? n(v, 2) : n(v, v >= 0.1 ? 3 : 4)),
    rnd = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    fit = (c) => {
      const r = c.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio || 1);
      ((c.width = Math.round(r.width * d)), (c.height = Math.round(r.height * d)));
      const g = c.getContext('2d');
      return (g.setTransform(d, 0, 0, d, 0, 0), [g, r.width, r.height]);
    };
  let S = new Reserve(),
    hist = [],
    grow = 1,
    anim = 0;
  const snap = () => hist.push([S.floor, S.price]),
    seedHist = () => {
      ((S = new Reserve({ price: 0.058 })), (hist = []));
      for (let i = 0; i < 13; i++) (S.trade(30 + i * 7, (rnd(i, 4) - 0.44) * 0.24), snap());
    },
    labFigures = () => {
      (($('f-floor').textContent = n(S.floor, 4)), ($('f-price').textContent = n(S.price, 3)), ($('f-eth').textContent = n(S.eth, 1)));
    },
    pct = (a, b) => {
      const v = (b / a - 1) * 100;
      return (v < 0 ? '−' : '+') + n(Math.abs(v), Math.abs(v) < 1 ? 2 : 1) + '%';
    },
    wild = () => {
      for (let i = 0; i < 100; i++) {
        const k = Math.random();
        (k < 0.4
          ? S.trade(Math.random() * 60, (Math.random() - 0.46) * 0.3)
          : k < 0.6
            ? S.sell(Math.random() * 0.4)
            : S.redeem(Math.random() * 8),
          i < 99 && i % 12 === 0 && snap());
      }
    },
    MOVES = [
      [
        'Dump 30%',
        () =>
          move2('Someone dumped.', () => {
            (S.sell(0.3), S.trade(12));
          }),
      ],
      ['Trade 50 ETH', () => move2('50 ETH changed hands.', () => S.trade(50, (Math.random() - 0.35) * 0.25))],
      ['Trade 500 ETH', () => move2('500 ETH changed hands.', () => S.trade(500, (Math.random() - 0.3) * 0.4))],
      ['Redeem 20M', () => move2('20M tokens were burned for ETH.', () => S.redeem(20))],
      ['100 random moves', () => move2('One hundred random moves.', wild)],
      [
        'Start over',
        () => {
          (seedHist(), (grow = 1), ($('said').textContent = 'Back to the start.'), labFigures(), pit2());
        },
      ],
    ];
  (($('moves').innerHTML = MOVES.map((m, i) => `<button class="btn ${i ? 'line' : ''}" data-m="${i}">${m[0]}</button>`).join('')),
    ($('moves').onclick = (e) => {
      const b = e.target.closest('button');
      b && MOVES[b.dataset.m][1]();
    }),
    seedHist(),
    labFigures(),
    ($('halves').innerHTML = [
      [Rules.STAKERS, 'To stakers, in ETH, when the epoch closes'],
      [Rules.FLOOR, 'Stays in the reserve and lifts the floor'],
      [Rules.TEAM, 'To the Staffa team'],
      [Rules.CLANKER, 'To Clanker, the launchpad'],
    ]
      .map(([v, t]) => `<div><span class="num">${+(v * 100).toFixed(4)}</span><span>${t}</span></div>`)
      .join('')),
    ($('vol').oninput = $('cut').oninput = pay2),
    pay2(),
    ($('vs').innerHTML = [
      ['Rewards', 'Paid in the same token, printed or taken from a stock that runs out', 'Paid in ETH that traders have already spent'],
      [
        'Trading fees',
        'Often go to the wallet of the team',
        'Half of what Clanker leaves goes to a contract that nobody can empty or redirect',
      ],
      [
        'Below backing',
        'The price can sink under the treasury value and holders are stuck',
        'Burn your tokens and take 95% of their part of the reserve',
      ],
      ['Leaving', 'Wait, or sell to whoever is still there', 'Redeem at any time. A stake is held until its first full epoch ends'],
      ['Headline number', 'A yearly yield with too many digits', 'None. Trading decides what you earn'],
    ]
      .map((r) => `<tr><th scope="row">${r[0]}</th><td data-l="A typical OHM fork">${r[1]}</td><td data-l="Staffa">${r[2]}</td></tr>`)
      .join('')),
    ($('settings').innerHTML = [
      ['Total supply', '1,000,000,000, fixed'],
      ['Trading fee', '2% on buys, 2.4% on sells'],
      ['Stakers', '0.375% of buys, 0.475% of sells'],
      ['Reserve', '0.375% of buys, 0.475% of sells'],
      ['Staffa team', '0.75% of buys, 0.95% of sells'],
      ['Clanker', '0.5% of each trade'],
      ['Epoch', '8 hours'],
      ['Kept when you redeem', '5% of the floor value'],
      ['Owner of the reserve', 'None'],
      ['Network', 'Base (8453)'],
    ]
      .map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`)
      .join('')),
    ($('toc').innerHTML = [...document.querySelectorAll('.doc h2')].map((h) => `<a href="#${h.id}">${h.textContent}</a>`).join('')));
  const live = Chain.live,
    SY = CONFIG.symbol;
  let past = null,
    raw = null,
    tab = 'buy',
    busy = !1,
    exact = null,
    q = null,
    qn = 0,
    log = [];
  const f = (v, d = 18) => Number(v) / 10 ** d,
    M = (v) => n(v, v >= 100 ? 1 : v > 0 && v < 0.01 ? 6 : 2) + 'M',
    E = (v) => (v > 0 && v < 0.001 ? n(v, Math.min(12, 1 - Math.floor(Math.log10(v)))) : sig(v)) + ' ETH',
    off = () => !Chain.me,
    note = (t) => {
      $('msg').textContent = t;
    },
    GAS = 200000000000000n,
    floor = () => (raw && raw.circ ? f(raw.reserve) / f(raw.circ, 24) : 0),
    held = () => raw.mine + raw.wait > 0n && raw.epoch < raw.since + 2n,
    out95 = (a) => (raw.circ ? (((a * raw.reserve) / raw.circ) * 95n) / 100n : 0n),
    at = (e) => new Date(Number(e) * 288e5).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }),
    mil = { unit: 'M ' + SY, d: 24, start: '1', max: () => raw.sta },
    TAB = {
      buy: {
        t: 'Buy',
        lab: 'ETH to spend',
        unit: 'ETH',
        d: 18,
        start: '0.05',
        max: () => (raw.eth > GAS ? raw.eth - GAS : 0n),
        go: 'Buy ' + SY,
      },
      stake: { ...mil, t: 'Stake', lab: 'Amount to stake', go: 'Stake' },
      sell: { ...mil, t: 'Sell', lab: 'Amount to sell', go: 'Sell for ETH' },
      redeem: { ...mil, t: 'Redeem', lab: 'Amount to burn', go: 'Burn and redeem' },
    },
    swaps = () => tab === 'buy' || tab === 'sell',
    units = () => {
      if (exact !== null) return exact;
      const T = TAB[tab],
        m = $('amount')
          .value.trim()
          .replace(',', '.')
          .match(/^(\d*)\.?(\d*)$/);
      return m ? BigInt((m[1] || '0') + (m[2] + '0'.repeat(T.d)).slice(0, T.d)) : 0n;
    },
    rows = (r) => r.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join(''),
    clock = () => {
      const s = 28800 - (Math.floor(Date.now() / 1e3) % 28800),
        p = (v) => String(v).padStart(2, '0');
      $('a-clock').textContent = `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
    };
  (setInterval(() => {
    $('v-app').hidden || clock();
  }, 1e3),
    clock());
  let qt,
    seen = null;
  const paid = (l) => {
    const per = (v) => Number(v) / 1e21,
      when = (t) => new Date(t * 1e3).toISOString().slice(5, 16).replace('T', ' '),
      total = l.reduce((a, r) => a + per(r.paid), 0),
      days = l.length / 3;
    past = l;
    $('paid').hidden = !l.length;
    $('p-sum').textContent = `1M staked ${CONFIG.symbol} earned ${E(total)} over the last ${l.length} epochs (${n(days, 1)} days).`;
    $('p-rows').innerHTML = l
      .slice()
      .reverse()
      .map((r) => `<tr><td>${when(r.end)}</td><td>${r.paid ? E(per(r.paid)).replace(' ETH', '') : '0'}</td></tr>`)
      .join('');
  };
  async function refresh() {
    if (live) {
      try {
        raw = await Chain.read();
        raw.epoch !== seen && ((seen = raw.epoch), Chain.history(raw.epoch).then(paid, () => (seen = null)));
      } catch (e) {
        raw || note('Base does not answer right now. ' + Chain.reason(e));
      }
      app2();
    }
  }
  async function act(run, done) {
    ((busy = !0), app2());
    try {
      const h = await run();
      (log.unshift([...done, h]), note(done.join('. ') + '.'), (exact = null), await refresh());
    } catch (e) {
      note(Chain.reason(e));
    }
    ((busy = !1), requote2(0));
  }
  async function join(p) {
    $('pick').hidden = !0;
    try {
      (note('Open your wallet to connect.'), await Chain.connect(p), note(''), await refresh());
    } catch (e) {
      (note(Chain.reason(e)), app2());
    }
  }
  if (
    ((Chain.onchange = refresh),
    ($('tabs').onclick = (e) => {
      const b = e.target.closest('button');
      !b || busy || ((tab = b.dataset.t), (exact = null), ($('amount').value = TAB[tab].start), note(''), requote2(0));
    }),
    ($('amount').oninput = () => {
      ((exact = null), note(''), requote2());
    }),
    ($('max').onclick = () => {
      ((exact = TAB[tab].max()), ($('amount').value = String(Math.floor(f(exact, TAB[tab].d) * 1e6) / 1e6)), requote2(0));
    }),
    ($('form').onsubmit = (e) => {
      if ((e.preventDefault(), !live)) return;
      if (off()) return pick2();
      const a = units();
      if (!(busy || !raw || !a || a > TAB[tab].max()))
        if (tab === 'buy') act(() => Chain.buy(a, note), [`Bought ${SY}`, `${E(f(a))} spent`]);
        else if (tab === 'stake') act(() => Chain.stake(a, note), [`Staked ${M(f(a, 24))}`, 'Counts from the next epoch']);
        else if (tab === 'sell') act(() => Chain.sell(a, note), [`Sold ${M(f(a, 24))}`, 'Paid in ETH']);
        else {
          const o = out95(a);
          act(() => Chain.redeem(a, (o * 99n) / 100n, note), [`Burned ${M(f(a, 24))}`, `${E(f(o))} out of the reserve`]);
        }
    }),
    ($('claim').onclick = () => act(() => Chain.claim(), ['Claimed', E(f(raw.claim))])),
    ($('collect').onclick = () => act(() => Chain.collect(), ['Collected', `${E(f(raw.waiting))} into the reserve`])),
    ($('unstake').onclick = () => act(() => Chain.unstake(raw.mine), [`Unstaked ${M(f(raw.mine, 24))}`, 'Back in your wallet'])),
    live)
  ) {
    const link = (k, a) => `<a href="${CONFIG.explorer}/${k}/${a}" target="_blank" rel="noopener" style="overflow-wrap:anywhere">${a}</a>`;
    (($('a-note').innerHTML = `Live on Base. The only ${SY} token is ${link('token', CONFIG.token)}`),
      ($('d-status').innerHTML =
        `${SY} is live on Base. Token: ${link('token', CONFIG.token)}. Reserve: ${link('address', CONFIG.reserve)}. No other address is ours.`),
      setInterval(() => {
        !$('v-app').hidden && !document.hidden && !busy && refresh();
      }, 15e3),
      refresh(),
      requote2(0));
  }
  (($('amount').value = TAB.buy.start), app2(), addEventListener('hashchange', route2));
  const bar = () => $('top').classList.toggle('on', scrollY > 30);
  addEventListener('scroll', bar, { passive: !0 });
  let rz;
  addEventListener('resize', () => {
    (clearTimeout(rz),
      (rz = setTimeout(() => {
        (pit2(), shore2());
      }, 120)));
  });
  let au,
    says = [];
  const say = (t, at2) => {
    says.push(
      setTimeout(() => {
        ($('say').classList.remove('on'),
          says.push(
            setTimeout(() => {
              t && (($('say').textContent = t), $('say').classList.add('on'));
            }, 260),
          ));
      }, at2),
    );
  };
  (($('enter').onclick = play2),
    ($('skip').onclick = () => {
      (au && (au.close().catch(() => {}), (au = null)), finish2());
    }),
    ($('replay').onclick = () => {
      (scrollTo({ top: 0, behavior: 'instant' }), play2());
    }),
    addEventListener('keydown', (e) => {
      e.key === 'Escape' && root.classList.contains('intro') && $('skip').click();
    }));
  const start = (d) => {
      d &&
        d.v === 2 &&
        (Object.assign(S, d.S),
        (hist = d.hist),
        ($('vol').value = d.vol),
        ($('cut').value = d.cut),
        d.in && root.classList.remove('intro', 'gate'),
        labFigures(),
        pay2());
      const boot = () => {
          let ok = !1;
          try {
            ok = Scene.init($('sea'), calm);
          } catch (e) {
            console.error(e);
          }
          (ok
            ? (root.classList.contains('gate') && Scene.gate(), Scene.draw(performance.now() / 1e3))
            : root.classList.remove('intro', 'gate'),
            route2(),
            bar());
        },
        F = document.fonts;
      F && F.load
        ? Promise.race([
            Promise.all([F.load('900 40px "Sofia Sans Extra Condensed Variable"'), F.load('600 16px "Sofia Sans Variable"')]),
            new Promise((r) => setTimeout(r, 1500)),
          ]).then(boot, boot)
        : boot();
    },
    hot = window.claude && window.claude.hot;
  (hot &&
    hot.snapshot &&
    hot.snapshot(() => ({
      v: 2,
      S: { ...S },
      hist: hist.slice(-60),
      vol: $('vol').value,
      cut: $('cut').value,
      in: !root.classList.contains('intro'),
    })),
    hot && hot.ready ? hot.ready(start) : start(hot && hot.data));
}
