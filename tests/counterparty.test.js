const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the shipped resolver without opening a server or contacting providers.
const root = path.resolve(__dirname, '..');
const context = {
  __dirname: root, process: {env: {}}, module: {exports: {}}, console,
  require(name) {
    if (['express', 'node-fetch'].includes(name)) return () => { throw new Error('Unexpected external call'); };
    if (name === 'yahoo-finance2') return {default: {}};
    return require(name);
  },
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'server.js'), 'utf8') + '\nglobalThis.resolve = resolveCounterparty;', context);

for (const mode of ['eq', 'fx', 'cd', 'ftd', 'ool', 'si']) {
  test(`JB HK uses its own desk and the same SG recipients: ${mode}`, () => {
    const account = {accountNo: 'TEST-JB', custodian: 'JB', mode};
    const hk = context.resolve({...account, book: 'HK'});
    const sg = context.resolve({...account, book: 'SG'});
    assert.equal(hk.resolvedAs, 'jb-hk');
    assert.equal(hk.displayName, 'Julius Baer HK');
    assert.ok(hk.to.length);
    assert.equal(JSON.stringify(hk.to), JSON.stringify(sg.to));
    assert.equal(JSON.stringify(hk.ccBackup), JSON.stringify(sg.ccBackup));
    assert.equal(sg.resolvedAs, 'jb-sg');
  });
}
