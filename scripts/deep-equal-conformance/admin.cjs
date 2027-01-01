'use strict';
// Run in a fresh process so the SDK imports the instrumented comparator once.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');

async function main() {
  const host = process.env.VPM_FUNCTIONS_HOST || path.join(__dirname, '../firebase-admin-conformance');
  const from = createRequire(path.resolve(host, 'package.json'));
  const entry = from.resolve('firebase-admin/app');
  const local = createRequire(entry);
  const key = local.resolve('fast-deep-equal');
  const original = local(key);
  const candidate = process.env.VPM_FUNCTIONS_HOST ? original : require('../../packages/vfast-deep-equal');
  if (process.env.VPM_FUNCTIONS_HOST) {
    assert.equal(require(path.resolve(path.dirname(key), 'package.json')).name, 'vfast-deep-equal');
  }
  let calls = 0;
  require.cache[key].exports = (a, b) => { calls++; return candidate(a, b); };
  try {
    const {initializeApp, deleteApp} = from('firebase-admin/app');
    const options = {projectId: 'local-test', databaseAuthVariableOverride: {uid: 'reader', roles: ['read']}};
    const app = initializeApp(options, 'options-trial');
    try {
      const copy = {databaseAuthVariableOverride: {roles: ['read'], uid: 'reader'}, projectId: 'local-test'};
      assert.equal(initializeApp(copy, app.name), app);
      copy.databaseAuthVariableOverride.roles.push('write');
      assert.throws(() => initializeApp(copy, app.name), {code: 'app/duplicate-app'});
      assert.equal(calls, 2);
    } finally {
      await deleteApp(app);
    }
    console.log('Firebase Admin reused the equivalent app and rejected changed nested options.');
  } finally {
    require.cache[key].exports = original;
  }
}
main().catch(error => {console.error(error);process.exitCode = 1;});
