'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const fixture = '../../../scripts/firebase-admin-conformance';
const key = require(fixture + '/upstream/test/resources/mock.key.json').private_key;
const privateKey = crypto.createPrivateKey(key);
const publicKey = crypto.createPublicKey(privateKey);
const pem = publicKey.export({format: 'pem', type: 'spki'});
const message = 'eyJhbGciOiJSUzI1NiJ9.' + Buffer.from(JSON.stringify({sub:'first', aud:'vpm-test', iat:1700000000})).toString('base64url');
const signature = crypto.sign('sha256', Buffer.from(message), privateKey).toString('base64url');
const secret = Buffer.alloc(32, 42);
const mac = crypto.createHmac('sha256', secret).update(message).digest('base64url');
function trial(name, algorithm, invoke, expected) {
  return {name, make(location) {
    const api = require(location)(algorithm);
    return () => invoke(api);
  }, validate(result) { assert.equal(result, expected); }};
}
run({
  root, upstream: path.resolve(__dirname, fixture, 'node_modules/jwa'), vpm: root,
  cases: [
    trial('RS256 verify KeyObject', 'RS256', api => api.verify(message, signature, publicKey), true),
    trial('RS256 verify repeated PEM', 'RS256', api => api.verify(message, signature, pem), true),
    trial('RS256 sign KeyObject', 'RS256', api => api.sign(message, privateKey), signature),
    trial('HS256 sign', 'HS256', api => api.sign(message, secret), mac),
    trial('HS256 verify', 'HS256', api => api.verify(message, mac, secret), true),
  ],
  files: ['bench/isolated.cjs', 'index.js', 'package.json', 'PROVENANCE.json',
    '../../scripts/firebase-admin-conformance/package-lock.json',
    '../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json'],
}).catch(error => { console.error(error); process.exitCode = 1; });
