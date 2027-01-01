'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const fixture = '../../../scripts/firebase-admin-conformance';
const key = crypto.createPrivateKey(require(fixture + '/upstream/test/resources/mock.key.json').private_key);
const pub = crypto.createPublicKey(key);
const header = {typ: 'JWT', alg: 'RS256', kid: 'fixture'};
const payload = {iss: 'service@example.test', aud: 'https://example.test', iat: 1700000000, exp: 1700003600};
const input = [header, payload].map(x => Buffer.from(JSON.stringify(x)).toString('base64url')).join('.');
const token = input + '.' + crypto.sign('sha256', Buffer.from(input), key).toString('base64url');
const secret = Buffer.alloc(32, 42);
const data = Buffer.alloc(65536, 97);
const large = Buffer.from('{"alg":"HS256"}').toString('base64url') + '.' + data.toString('base64url');
const largeToken = large + '.' + crypto.createHmac('sha256', secret).update(large).digest('base64url');
function test(name, action, check) {
  return {name, make(location) {
    const api = require(location);
    return () => action(api);
  }, validate: check};
}
run({
  root, upstream: path.resolve(__dirname, fixture, 'node_modules/jws'), vpm: root,
  cases: [
    test('Decode a Google token', api => api.decode(token), value => {
      assert.deepEqual(value.header, header);
      assert.deepEqual(value.payload, payload);
    }),
    test('RS256 verify public key', api => api.verify(token, 'RS256', pub), ok => assert.equal(ok, true)),
    test('RS256 sign service claims', api => api.sign({header, payload, key, privateKey: key}), value => assert.equal(value, token)),
    test('HS256 verify 64 KiB', api => api.verify(largeToken, 'HS256', secret), ok => assert.equal(ok, true)),
  ],
  files: ['bench/isolated.cjs', 'index.js', 'lib', 'package.json', 'PROVENANCE.json', '../vjwa/index.js',
    '../../scripts/firebase-admin-conformance/package-lock.json',
    '../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json'],
}).catch(error => { console.error(error); process.exitCode = 1; });
