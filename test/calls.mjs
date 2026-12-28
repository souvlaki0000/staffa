// The app encodes its calls by hand, without a library. This compares them with viem and with the compiled contract.
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
import { encodeFunctionData, encodeAbiParameters, parseAbi, parseAbiParameters, toFunctionSelector } from 'viem';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const TOKEN = '0x00000000000000000000000000000000a1a1cccc', ZERO = '0x' + '0'.repeat(40);
const box = vm.createContext({ BigInt, Date, Map, Math, Number, String, Object, Array, addEventListener() {}, dispatchEvent() {}, Event: class {} });
vm.runInContext(read('../src/config.js') + `CONFIG.token = '${TOKEN}';` + read('../src/chain.js') + ';globalThis.C = CONFIG; globalThis.X = Chain._;', box);
const { C, X } = box, key = [ZERO, TOKEN, 0, C.spacing, C.hook];

const SIG = { look: 'look(address)', stake: 'stake(uint256)', unstake: 'unstake(uint256)', claim: 'claim()', collect: 'collect()', accAt: 'accAt(uint256)', owed: 'owed(address,address)', redeem: 'redeem(uint256,uint256)', approve: 'approve(address,uint256)', allowance: 'allowance(address,address)', balanceOf: 'balanceOf(address)', quote: 'quoteExactInputSingle(((address,address,uint24,int24,address),bool,uint128,bytes))', execute: 'execute(bytes,bytes[],uint256)', slot0: 'getSlot0(bytes32)', permit: 'approve(address,address,uint160,uint48)', permitted: 'allowance(address,address,address)' };
const SEL = Object.fromEntries([...read('../src/chain.js').match(/SEL = \{(.*?)\}/s)[1].matchAll(/(\w+): '(0x[0-9a-f]{8})'/g)].map(m => [m[1], m[2]]));
let n = 0; const same = (a, b, what) => { if (a !== b) { console.error('MISMATCH', what, '\n', a, '\n', b); process.exit(1); } n++; };
for (const k in SEL) same(SEL[k], toFunctionSelector('function ' + SIG[k]), k);

for (const buy of [true, false]) for (const [a, min] of [[5n * 10n ** 16n, 18n * 10n ** 24n], [1n, 0n], [10n ** 27n, 10n ** 18n]]) {
  same(X.asks(buy, a), encodeFunctionData({ abi: parseAbi(['struct K { address a; address b; uint24 c; int24 d; address e; }', 'struct Q { K k; bool z; uint128 a; bytes h; }', 'function quoteExactInputSingle(Q q) returns (uint256, uint256)']), args: [{ k: { a: key[0], b: key[1], c: key[2], d: key[3], e: key[4] }, z: buy, a, h: '0x' }] }), 'quote');
  const mine = X.swap(buy, a, min), limit = BigInt('0x' + mine.slice(10 + 128, 10 + 192));
  const one = encodeAbiParameters(parseAbiParameters('((address,address,uint24,int24,address) k,bool z,uint128 a,uint128 m,bytes h) p'), [{ k: key, z: buy, a, m: min, h: '0x' }]);
  const pair = (c, v) => encodeAbiParameters(parseAbiParameters('address,uint256'), [c, v]);
  const input = encodeAbiParameters(parseAbiParameters('bytes,bytes[]'), ['0x060c0f', [one, pair(buy ? ZERO : TOKEN, a), pair(buy ? TOKEN : ZERO, min)]]);
  same(mine, encodeFunctionData({ abi: parseAbi(['function execute(bytes,bytes[],uint256) payable']), args: ['0x10', [input], limit] }), 'swap');
}
console.log(`calls: ${n} encodings match`);
