'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('../../../scripts/bench-process.cjs');
const { upstream, vpm, mint, host, publicKey } = require('../../../scripts/jwt-conformance/firebase-host.cjs');
delete process.env.FIREBASE_AUTH_EMULATOR_HOST;

const token = mint();
const expired = mint({exp: 1700000001});
const second = mint({sub: 'second'});
let instance;
function admin(target) {
  instance ??= host(target);
  return instance.auth;
}
const cases = [
  {
    name: 'Decode complete ID token',
    make(target) {
      const jwt = require(target);
      return () => jwt.decode(token, {complete: true});
    },
    validate(value) {
      assert.equal(value.header.kid, 'demo');
      assert.equal(value.payload.sub, 'first');
    },
  },
  {
    name: 'RS256 verify with reused public PEM',
    make(target) {
      const jwt = require(target);
      return () => jwt.verify(token, publicKey, {algorithms: ['RS256']});
    },
    validate: value => assert.equal(value.sub, 'first'),
  },
  {
    name: 'Admin verifyIdToken with cached certificate', async: true,
    make(target) {
      const auth = admin(target);
      return () => auth.verifyIdToken(token);
    },
    validate: value => assert.equal(value.uid, 'first'),
  },
  {
    name: 'Admin verify caller and second identity', async: true,
    make(target) {
      const auth = admin(target);
      return async () => [await auth.verifyIdToken(token), await auth.verifyIdToken(second)];
    },
    validate: pair => assert.deepEqual(pair.map(x => x.uid), ['first', 'second']),
  },
  {
    name: 'Admin reject expired token', async: true,
    make(target) {
      const auth = admin(target);
      return async () => {
        try { await auth.verifyIdToken(expired); return 'accepted'; }
        catch (error) { return error.code; }
      };
    },
    validate: code => assert.equal(code, 'auth/id-token-expired'),
  },
];

run({root: vpm, upstream, vpm, cases, cleanup: () => instance?.close(), files: [
  'index.js', 'lib', 'package.json', 'PROVENANCE.json', 'bench/firebase.cjs',
  '../vjws/index.js', '../vjws/lib', '../vjwa/index.js', '../vms/index.js',
  '../../scripts/jwt-conformance/firebase-host.cjs', '../../scripts/firebase-admin-conformance/package-lock.json',
  '../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json',
]}).catch(error => { console.error(error); process.exitCode = 1; });
