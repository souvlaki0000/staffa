// Compiles the contracts with solc-js and writes test/build.json.
const solc = require('solc'), fs = require('fs'), path = require('path');
const sources = {};
for (const f of ['StaffaReserve.sol', 'Mocks.sol']) sources[f] = { content: fs.readFileSync(path.join(__dirname, '../contracts', f), 'utf8') };
const settings = { evmVersion: 'paris', optimizer: { enabled: true, runs: 500 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } };
const out = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings })));
for (const e of out.errors || []) if (!/selfdestruct/.test(e.message)) console.log(e.formattedMessage);
const build = {};
for (const f in out.contracts) for (const c in out.contracts[f]) build[c] = { abi: out.contracts[f][c].abi, bytecode: '0x' + out.contracts[f][c].evm.bytecode.object };
fs.writeFileSync(path.join(__dirname, 'build.json'), JSON.stringify(build));
console.log('StaffaReserve:', build.StaffaReserve.bytecode.length / 2 - 1, 'bytes');
