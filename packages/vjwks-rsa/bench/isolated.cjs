'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const {createPublicKey} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const fixture = '../../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json';
const key = createPublicKey(require(fixture).private_key);
const pem = key.export({format:'pem', type:'spki'});
const doc = {keys:[{...key.export({format:'jwk'}), kid:'one', alg:'RS256', use:'sig'}]};
const fetcher = async () => doc;
function checkKey(text) {
  // PEM's final line ending is optional. Compare the imported public key.
  assert.equal(createPublicKey(text).export({format:'pem', type:'spki'}), pem);
}
function signingKeys(name, concurrent) {
  return {name, async:true, make(location) {
    const client = require(location)({cache:false, fetcher, jwksUri:'https://example.invalid/keys'});
    const resolve = async () => (await client.getSigningKeys())[0].getPublicKey();
    return concurrent ? () => Promise.all([resolve(),resolve(),resolve(),resolve()]) : resolve;
  }, validate(value) {
    if (!concurrent) return checkKey(value);
    assert.equal(value.length,4);
    value.forEach(checkKey);
  }};
}
run({
  root, upstream:path.resolve(root,'../../scripts/jwks-conformance/node_modules/jwks-rsa'), vpm:root,
  cases:[
    signingKeys('Admin key import and PEM export', false),
    signingKeys('Four simultaneous imports', true),
    {name:'Cached key by ID', async:true, async make(location) {
      const client = require(location)({fetcher, jwksUri:'https://example.invalid/keys'});
      await client.getSigningKey('one');
      return () => client.getSigningKey('one');
    }, validate(result) { checkKey(result.getPublicKey()); }},
  ],
  files:['bench/isolated.cjs','index.js','lib','package.json','PROVENANCE.json',
    '../../scripts/jwks-conformance/package-lock.json', fixture.slice(3)],
}).catch(error => {console.error(error); process.exitCode = 1;});
