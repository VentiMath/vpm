'use strict';
// The Firestore branch of Admin uses Auth 10, even alongside the top-level
// Auth 11 package. Resolve from its actual caller to exercise the right JWT.
const {createRequire} = require('node:module');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createPublicKey, verify} = require('node:crypto');
const key = require('./upstream/test/resources/mock.key.json').private_key;
const publicKey = createPublicKey(key);
const api = createRequire(path.resolve(__dirname, 'node_modules/@google-cloud/firestore-api/package.json'));
const gax = createRequire(api.resolve('google-gax'));
const auth = createRequire(gax.resolve('google-auth-library'));
assert.equal(gax('google-auth-library/package.json').version, '10.5.0');
const entry = auth.resolve('gtoken');
const stock = auth('gtoken');
const client = auth.resolve('./auth/jwtclient');
const email = 'service@example.invalid';
const audience = 'https://example.invalid/target';

function caller(tokens) {
  const before = require.cache[client];
  try {
    require.cache[entry].exports = tokens;
    delete require.cache[client];
    return require(client).JWT;
  } finally {
    require.cache[entry].exports = stock;
    if (before) require.cache[client] = before;
    else delete require.cache[client];
  }
}

async function check(tokens) {
  const JWT = caller(tokens);
  const requests = [];
  const jwt = new JWT({email, key, scopes:['read', 'write'], subject:'user@example.invalid'});
  jwt.transporter = { async request({method, data}) {
    assert.equal(method, 'POST');
    assert(data instanceof URLSearchParams);
    assert.equal(data.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
    const [head, body, signature] = data.get('assertion').split('.');
    assert(verify('sha256', Buffer.from(head+'.'+body), publicKey, Buffer.from(signature, 'base64url')));
    const claims = JSON.parse(Buffer.from(body, 'base64url'));
    assert.equal(claims.iss, email);
    assert.equal(claims.sub, 'user@example.invalid');
    assert.equal(claims.scope, 'read write');
    assert.equal(claims.exp - claims.iat, 3600);
    requests.push(claims.target_audience);
    return {data:claims.target_audience ? {id_token:'offline-id'} : {access_token:'offline-access', expires_in:3600}};
  }};
  const result = await jwt.authorize();
  assert(jwt.gtoken instanceof tokens.GoogleToken);
  assert.equal(result.access_token,'offline-access');
  assert(result.expiry_date > Date.now());
  assert.equal((await jwt.getAccessToken()).token, 'offline-access');
  assert.equal(await jwt.fetchIdToken(audience), 'offline-id');
  assert.deepEqual(requests, [undefined, audience]);
}
(async () => {
  await check(stock);
  await check(require('../../packages/vgtoken'));
  console.log('Firestore Auth 10.5.0 with gtoken 8.0.0 and vgtoken passed access, cache and audience-specific ID checks');
})().catch(error => { console.error(error); process.exitCode = 1; });
