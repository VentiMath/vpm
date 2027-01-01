'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const {verify} = require('node:crypto');
const {mint, publicKey} = require('./firebase-host.cjs');
const key = require('../firebase-admin-conformance/upstream/test/resources/mock.key.json').private_key;
const installed = createRequire(path.resolve(process.argv[2], 'package.json'));
delete process.env.FIREBASE_AUTH_EMULATOR_HOST;

async function firebase() {
  const {initializeApp, deleteApp} = installed('firebase-admin/app');
  const app = initializeApp({projectId:'vpm-test', credential: {
    getAccessToken: async () => { throw new Error('Unexpected credential request'); },
  }});
  try {
    const auth = installed('firebase-admin/auth').getAuth(app);
    auth.idTokenVerifier.signatureVerifier.keyFetcher.fetchPublicKeys = async () => ({demo: publicKey});
    const token = mint();
    assert.equal((await auth.verifyIdToken(token)).uid, 'first');
    await assert.rejects(auth.verifyIdToken(mint({exp:1700000001})), {code:'auth/id-token-expired'});
    await assert.rejects(auth.verifyIdToken(mint({aud:'another'})), {code:'auth/argument-error'});
    await assert.rejects(auth.verifyIdToken(mint({}, 'missing')), {code:'auth/argument-error'});
    const jwt = createRequire(installed.resolve('firebase-admin/auth'))('jsonwebtoken');
    assert.equal(jwt.verify(jwt.sign({}, 'test-key', {expiresIn:'2h', subject:'first'}),
      'test-key', {algorithms:['HS256']}).sub, 'first');
  } finally { await deleteApp(app); }
}

const email = 'fixture@example.invalid';
function inspect(token) {
  const parts = token.split('.');
  assert.equal(parts.length, 3);
  const [header, body, signature] = parts;
  assert.equal(JSON.parse(Buffer.from(header, 'base64url')).alg, 'RS256');
  assert(verify('sha256', Buffer.from(header + '.' + body), publicKey, Buffer.from(signature, 'base64url')));
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  assert.equal(claims.iss, email);
  return claims;
}
async function google() {
  const audience = 'https://example.invalid';
  const {JWTAccess} = installed('google-auth-library');
  const access = new JWTAccess(email, key, 'demo');
  const bearer = access.getRequestHeaders(audience).get('authorization');
  assert.equal(inspect(bearer.slice('Bearer '.length)).aud, audience);

  // Auth 11 ships its own signer. Older Firestore clients additionally
  // resolve standalone gtoken, so test both when checking a mixed graph.
  const auth = createRequire(installed.resolve('google-auth-library'));
  await exerciseToken(auth('./gtoken/googleToken').GoogleToken);
  if (!process.argv.includes('--bundled-only')) await exerciseToken(installed('gtoken').GoogleToken);
}
async function exerciseToken(GoogleToken) {
  let requests = 0;
  const client = new GoogleToken({iss:email, key, scope:'fixture', transporter:{
    async request({data}) {
      requests++;
      assert.equal(inspect(data.get('assertion')).scope, 'fixture');
      return {data:{access_token:'offline', expires_in:3600}};
    },
  }});
  assert.equal((await client.getToken()).access_token, 'offline');
  assert.equal(requests, 1);
}
(async () => {
  await firebase();
  await google();
  console.log('Admin JWT verification, duration claims, JWTAccess and GoogleToken signing passed offline');
})().catch(error => { console.error(error); process.exitCode = 1; });
