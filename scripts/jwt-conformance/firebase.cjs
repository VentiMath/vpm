'use strict';
const assert = require('node:assert/strict');
const { upstream, vpm, mint, host } = require('./firebase-host.cjs');
delete process.env.FIREBASE_AUTH_EMULATOR_HOST;

async function exercise(target) {
  const {auth, close} = host(target);
  try {
    const token = mint();
    const accepted = await auth.verifyIdToken(token);
    assert.equal(accepted.uid, 'first');
    assert.equal(accepted.firebase.sign_in_provider, 'password');
    const second = await auth.verifyIdToken(mint({sub: 'second', firebase: {sign_in_provider: 'anonymous'}}));
    assert.equal(second.uid, 'second');
    const errors = [];
    async function refuses(input, code, revocation = false) {
      await assert.rejects(auth.verifyIdToken(input, revocation), error => {
        assert.equal(error.code, code);
        errors.push(error.code);
        return true;
      });
    }
    const invalid = 'auth/argument-error';
    await refuses(mint({exp: 1700000001}), 'auth/id-token-expired');
    await refuses(mint({aud: 'other'}), invalid);
    await refuses(mint({iss: 'other'}), invalid);
    await refuses(mint({sub: ''}), invalid);
    await refuses(mint({}, 'unknown'), invalid);
    await refuses('invalid', invalid);
    const parts = token.split('.');
    parts[1] = mint({sub: 'changed'}).split('.')[1];
    await refuses(parts.join('.'), invalid);
    auth.getUser = async uid => ({uid, disabled: true});
    await refuses(token, 'auth/user-disabled', true);
    auth.getUser = async uid => ({uid, tokensValidAfterTime: new Date(1700000010000).toUTCString()});
    await refuses(token, 'auth/id-token-revoked', true);
    return {accepted, second, errors};
  } finally { await close(); }
}

(async () => {
  const control = await exercise(upstream);
  assert.deepEqual(await exercise(vpm), control);
  console.log('Firebase Admin 14.5.0 matched two signed identities and nine rejection paths.');
})().catch(error => { console.error(error); process.exitCode = 1; });
