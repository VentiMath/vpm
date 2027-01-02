'use strict';
// Offline check for applications whose site tests import server code. Check
// each project on its own so a Functions install cannot mask a missing root pin.
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {execFileSync} = require('node:child_process');
const path = require('node:path');

const services = {
  'vfirebase-admin/app': ['applicationDefault', 'cert', 'deleteApp', 'getApps', 'initializeApp'],
  'vfirebase-admin/auth': ['getAuth'],
  'vfirebase-admin/firestore': ['FieldValue', 'Filter', 'Firestore', 'Timestamp', 'getFirestore'],
  'vfirebase-admin/storage': ['getStorage'],
  'vfirebase-functions/v2/https': ['onRequest', 'onCall'],
};
function esm() {
  return 'import assert from "node:assert/strict";' +
    'for (const [name, keys] of Object.entries(' + JSON.stringify(services) + ')) {' +
    'const m = await import(name); for (const key of keys) assert.equal(typeof m[key],"function",name+"."+key); }';
}
async function test(root) {
  const base = path.resolve(root, 'package.json');
  const load = createRequire(base);
  const metadata = load(base);
  for (const name of ['vfirebase-admin', 'vfirebase-functions']) {
    assert.ok(metadata.dependencies[name], name);
    assert.ok(!metadata.dependencies[name.slice(1)], 'remove duplicate ' + name);
  }
  for (const [name, members] of Object.entries(services)) {
    const sdk = load(name);
    for (const key of members) assert.equal(typeof sdk[key], 'function', name + '.' + key);
  }
  // Tools use both ESM and CommonJS. Resolve bare imports from the
  // consumer, never from this workspace or a service's nested install.
  execFileSync(process.execPath, process.versions.bun ? ['-e', esm()] : ['--input-type=module', '-e', esm()], {
    cwd: path.dirname(base), stdio: 'inherit',
  });
  const functions = createRequire(load.resolve('vfirebase-functions/v2/https'));
  const admin = load('vfirebase-admin/app');
  assert.equal(functions('vfirebase-admin/app'), admin);
  assert.equal(typeof load('vfirebase-functions/v2').logger.error, 'function');
  const client = admin.initializeApp({projectId: 'demo-root'}, 'vpm-root');
  try {
    assert.ok(functions('vfirebase-admin/app').getApps().includes(client));
    const db = load('vfirebase-admin/firestore').getFirestore(client);
    assert.equal(db.doc('trials/check').path, 'trials/check');
    assert.equal(typeof load('vfirebase-admin/auth').getAuth(client).getUser, 'function');
    assert.equal(typeof load('vfirebase-admin/storage').getStorage(client).bucket, 'function');
  } finally {
    await admin.deleteApp(client);
  }
  assert.ok(!admin.getApps().includes(client));
  console.log('Admin and Functions root imports and shared registry passed');
}
test(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
