'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {createPublicKey, verify} = require('node:crypto');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const key = require('../../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json').private_key;
const publicKey = createPublicKey(key);
function exchange(name, fresh, id) {
  return {name, async:true, async make(location) {
    const {GoogleToken} = require(location);
    let assertion;
    const instance = new GoogleToken({
      iss:'fixture@example.invalid', key, scope:['read','write'],
      additionalClaims:id ? {target_audience:'https://example.invalid'} : undefined,
      transporter:{async request({data}) {
        assertion = data.get('assertion');
        return {data:id ? {id_token:'issued'} : {access_token:'issued', expires_in:3600}};
      }},
    });
    if (!fresh) await instance.getToken();
    return async () => {
      const token = await instance.getToken({forceRefresh:fresh});
      return {token, assertion};
    };
  }, validate({token, assertion}) {
    assert.equal(id ? token.id_token : token.access_token, 'issued');
    const [head, body, signature] = assertion.split('.');
    assert(verify('sha256', Buffer.from(head+'.'+body), publicKey, Buffer.from(signature, 'base64url')));
    const payload = JSON.parse(Buffer.from(body,'base64url'));
    assert.equal(payload.scope,'read write');
    assert.equal(payload.target_audience, id ? 'https://example.invalid' : undefined);
  }};
}
run({
  root, upstream:path.resolve(root,'../../scripts/firebase-admin-conformance/node_modules/gtoken'), vpm:root,
  cases:[exchange('Reuse cached token',false,false),exchange('Refresh service access',true,false),
    exchange('Sign audience-specific ID request',true,true)],
  files:['index.js','package.json','PROVENANCE.json','bench/isolated.cjs','../vjws/index.js','../vjws/lib','../vjwa/index.js',
    '../../scripts/firebase-admin-conformance/package-lock.json','../../scripts/firebase-admin-conformance/upstream/test/resources/mock.key.json'],
}).catch(error => {console.error(error); process.exitCode = 1;});
