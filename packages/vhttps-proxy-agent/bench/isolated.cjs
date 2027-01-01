'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const name = require('../PROVENANCE.json').upstream.package;
const upstream = path.resolve(root,'../../scripts/firebase-admin-conformance/node_modules',name);
const files = ['index.js','package.json','PROVENANCE.json','bench/isolated.cjs',
  '../../scripts/firebase-admin-conformance/package-lock.json'];
assert.equal(require(path.join(upstream,'package.json')).version, require('../package.json').version);

files.push('lib','../vagent-base/index.js');
const cases = [false,true].map(auth => ({
  name:auth ? 'Authenticated proxy setup' : 'Plain proxy setup',
  make(location) {
    const {HttpsProxyAgent} = require(location);
    const proxy = auth ? 'https://user:pass@proxy.example.invalid:8443' : 'http://proxy.example.invalid:3128';
    const config = {keepAlive:true, maxSockets:4};
    return () => new HttpsProxyAgent(proxy,config);
  },
  validate(agent) {
    assert.equal(agent.proxy.hostname,'proxy.example.invalid');
    assert.equal(agent.proxy.port,auth ? '8443' : '3128');
    assert.equal(agent.maxSockets,4);
    agent.destroy();
  },
}));
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
