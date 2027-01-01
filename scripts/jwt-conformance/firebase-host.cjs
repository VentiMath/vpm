'use strict';
const assert = require('node:assert/strict');
const { createPublicKey, sign } = require('node:crypto');
const { createRequire } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');

const fixture = path.resolve(__dirname, '../firebase-admin-conformance');
const upstream = path.join(fixture, 'node_modules/jsonwebtoken');
const vpm = path.resolve(__dirname, '../../packages/vjsonwebtoken');
const key = require('../firebase-admin-conformance/upstream/test/resources/mock.key.json').private_key;
const publicKey = createPublicKey(key).export({type: 'spki', format: 'pem'});

// Both workers sign identical synthetic claims outside the measured region.
// Use the published Admin test key, never a local project credential.
function mint(overrides = {}, kid = 'demo') {
  const claims = {
    sub: 'first', aud: 'vpm-test', iss: 'https://securetoken.google.com/vpm-test',
    iat: 1700000000, auth_time: 1700000000, exp: 4102444800,
    firebase: {sign_in_provider: 'password'}, ...overrides,
  };
  const input = [{alg: 'RS256', typ: 'JWT', kid}, claims]
    .map(value => Buffer.from(JSON.stringify(value)).toString('base64url')).join('.');
  return input + '.' + sign('RSA-SHA256', Buffer.from(input), key).toString('base64url');
}

// Leave the npm Admin installation untouched. Only the caller's resolution
// of jsonwebtoken changes. All other imports use the same locked fixture.
function host(target) {
  const root = fs.mkdtempSync(path.join(fixture, '.jwt-'));
  const dispose = () => fs.rmSync(root, {recursive: true, force: true});
  try {
    const admin = path.join(fixture, 'node_modules/firebase-admin');
    fs.cpSync(path.join(admin, 'lib'), path.join(root, 'lib'), {recursive: true});
    fs.copyFileSync(path.join(admin, 'package.json'), path.join(root, 'package.json'));
    fs.mkdirSync(path.join(root, 'node_modules'));
    fs.symlinkSync(target, path.join(root, 'node_modules/jsonwebtoken'), 'junction');
    const load = createRequire(path.join(root, 'lib/utils/jwt.js'));
    assert.equal(fs.realpathSync(load.resolve('jsonwebtoken')), fs.realpathSync(require.resolve(target)));
    const { initializeApp, deleteApp } = require(root + '/lib/app');
    const { getAuth } = require(root + '/lib/auth');
    const app = initializeApp({projectId: 'vpm-test', credential: {
      getAccessToken: async () => { throw new Error('Unexpected credential request'); },
    }});
    const auth = getAuth(app);
    auth.idTokenVerifier.signatureVerifier.keyFetcher.fetchPublicKeys = async () => ({demo: publicKey});
    return {auth, async close() {
      try { await deleteApp(app); } finally { dispose(); }
    }};
  } catch (error) {
    dispose();
    throw error;
  }
}
module.exports = { upstream, vpm, mint, publicKey, host };
