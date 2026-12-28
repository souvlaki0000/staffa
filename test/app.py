"""Runs the real page in Chromium with a fake wallet and a fake RPC. Nothing reaches Base."""
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAKE = json.dumps({'token': '0x' + 'a1' * 18 + 'cccc', 'pool': '0x' + 'c3' * 32, 'reserve': '0x' + 'b2' * 20})  # made up
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), 'dist/live.html', FAKE], check=True)

E18, M = 10 ** 18, 10 ** 24
word = lambda *v: '0x' + ''.join('%064x' % x for x in v)
epoch = int(time.time()) // 28800
root_price = int((1 / 2.57e-9) ** .5 * 2 ** 96)
state = dict(tokens=30 * M, eth=2 * E18, staked=0, since=0, claim=0)

def answer(method, params):
    if method == 'eth_getBalance': return hex(state['eth'])
    if method == 'eth_getTransactionReceipt': return {'status': '0x1'}
    if method != 'eth_call': return None
    data = params[0]['data']; call = data[:10]
    if call == '0xf826c035':  # look: reserve, circulating, pot, active, pending, mine, waiting, since, claim, epoch
        return word(3 * E18 // 10, 1000 * M, E18 // 20, 8 * M, M, state['staked'], 0, state['since'], state['claim'], epoch)
    if call == '0xae79e69d':  # accAt: running total of ETH per staked token, one epoch skipped
        e = int(data[10:], 16); k = max(0, e - (epoch - 6)); return word(0 if e == epoch - 3 else k * 4 * 10 ** 16)
    if call == '0xaa9d21cb':  # quote
        amount, buy = int(data[10 + 64 * 7:10 + 64 * 8], 16), int(data[10 + 64 * 6:10 + 64 * 7], 16)
        return word(int(amount / 2.6e-9) if buy else int(amount * 2.5e-9), 0)
    return {'0xc815641c': word(root_price, 0, 0, 0), '0x70a08231': word(50 * M if data.lower().endswith('dead') else state['tokens']), '0xdd62ed3e': word(0), '0x927da105': word(0, 0, 0), '0x28079e4a': word(E18 // 100)}.get(call, '0x')

def rpc(route):
    body = json.loads(route.request.post_data)
    one = lambda r: {'jsonrpc': '2.0', 'id': r['id'], 'result': answer(r['method'], r['params'])}
    route.fulfill(json=[one(r) for r in body] if isinstance(body, list) else one(body), headers={'access-control-allow-origin': '*'})

WALLET = """
window.__tx = [];
const provider = { on() {}, request: async ({ method, params }) => {
  if (method === 'eth_requestAccounts') return ['0x2222222222222222222222222222222222222222'];
  if (method === 'eth_chainId') return '0x2105';
  if (method === 'eth_sendTransaction') { window.__tx.push(params[0]); return '0x' + 'ab'.repeat(32); }
} };
const announce = () => dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info: { uuid: '1', name: 'Test wallet', rdns: 'test.wallet' }, provider }) }));
addEventListener('eip6963:requestProvider', announce); announce();
try { sessionStorage.setItem('staffa-intro', '1') } catch (e) {}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for width, height in ((1280, 860), (390, 844)):
        state.update(staked=0, since=0, claim=0)
        page = browser.new_context(viewport={'width': width, 'height': height}, is_mobile=width < 700, has_touch=width < 700).new_page()
        errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
        page.route(re.compile('mainnet.base.org|publicnode'), rpc); page.add_init_script(WALLET)
        page.goto('file://' + os.path.join(ROOT, 'dist/live.html') + '#app'); page.wait_for_timeout(1500)
        page.evaluate('Scene.run(false)'); page.click('#go'); page.wait_for_timeout(900)

        def sent(wait=2500):
            page.wait_for_timeout(wait); got = [t['data'][:10] for t in page.evaluate('__tx')]; page.evaluate('__tx.length = 0'); return got
        def check(what, got, want):
            assert got == want, (what, got, want); print(f'{width}px  {what}: ok')
        def tab(name): page.click(f'[data-t={name}]'); page.wait_for_timeout(700); page.click('#go')

        page.click('#go'); check('buy', sent(), ['0x3593564c'])
        tab('stake'); check('approve, stake', sent(), ['0x095ea7b3', '0xa694fc3a'])
        tab('sell'); check('approve twice, sell', sent(4000), ['0x095ea7b3', '0x87517c45', '0x3593564c'])
        tab('redeem'); check('approve, redeem', sent(), ['0x095ea7b3', '0x7cbc2373'])
        state.update(staked=4 * M, since=epoch - 3, claim=5 * 10 ** 14); page.click('[data-t=buy]'); page.evaluate('Chain.onchange()'); page.wait_for_timeout(700)
        for button, call in (('claim', '0x4e71d92d'), ('unstake', '0x2e17de78'), ('collect', '0xe5225381')):
            page.click('#' + button); check(button, sent(1500), [call])
        rows = page.evaluate("[...document.querySelectorAll('#p-rows tr')].map(r => r.lastChild.textContent)")
        check('epoch history', (len(rows) > 5, rows[0], rows[1], rows[2]), (True, '0.000040', '0.000080', '0'))
        assert page.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0, 'the page is wider than the screen'
        assert page.evaluate("[...document.querySelectorAll('.four .num')].every(e => e.scrollWidth <= e.clientWidth + 1)"), 'a number is cut'
        assert not errors, errors
        page.screenshot(path=os.path.join(ROOT, f'dist/app-{width}.png'), full_page=True)
    browser.close()
print('app: all good')
