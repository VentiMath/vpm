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

const cases = [
  {name:'Disabled metadata logger lookup',make(location) {
    const api = require(location);
    delete process.env.GOOGLE_SDK_NODE_LOGGING;
    api.setBackend(undefined);
    return () => api.log('gcp-metadata');
  },validate(log) {assert.equal(typeof log.debug,'function');}},
  {name:'Disabled request debug',make(location) {
    const log = require(location).log('gcp-metadata');
    const request = {url:'http://example.invalid/metadata'};
    return () => log.debug('instance request %j',request);
  },validate(value) {assert.equal(value,undefined);}},
  {name:'Structured metadata record',make(location) {
    const api = require(location);
    process.env.GOOGLE_SDK_NODE_LOGGING = '*';
    let record;
    // Upstream asks for a namespace writer. VPM uses the public log method.
    const write = (fields,json) => { record = json; };
    api.setBackend(api.getStructuredBackend({
      setFilters() {}, makeLogger() { return write; }, log(ns,fields,json) { write(fields,json); },
    }));
    const log = api.log('gcp-metadata');
    return () => { log.debug('instance metadata is %s','fixture'); return record; };
  },validate(text) {
    const event = JSON.parse(text);
    assert.equal(event.severity,'DEBUG');
    assert.equal(event.message,'instance metadata is fixture');
  }},
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
