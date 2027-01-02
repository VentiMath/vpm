'use strict';
const {createRequire} = require('node:module');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const admin = createRequire(root.resolve('firebase-admin/app'));
const firestore = createRequire(admin.resolve('@google-cloud/firestore'));
const storage = createRequire(admin.resolve('@google-cloud/storage'));
const generated = firestore('vgoogle-cloud-firestore-api');
assert.equal(generated.FirestoreAdminClient,undefined);
assert.equal(typeof generated.FirestoreClient,'function');
assert.equal(typeof generated.protos.google.firestore.v1.Document,'function');
// npm and Bun may install separate directories for the same Auth archive
// under the original Admin import and the native VPM dependency. The graph
// checker verifies both against the manifest. VPM clients share one class.
const auth = storage('vgoogle-auth-library');
assert.equal(firestore('vgoogle-auth-library'),auth);
assert.equal(firestore('vgoogle-gax').googleAuthLibrary,auth);
assert.equal(admin('google-auth-library/package.json').name,'vgoogle-auth-library');
assert.equal(admin('google-auth-library/package.json').version,storage('vgoogle-auth-library/package.json').version);
assert.equal(firestore('vgoogle-gax').grpc.Server,undefined);
assert.equal(firestore('vopentelemetry-api').logs,undefined);
const {initializeApp,deleteApp} = root('firebase-admin/app');
async function run() {
  const app = initializeApp({projectId:'fixture'});
  try {
    const {getFirestore,Filter} = root('firebase-admin/firestore');
    const db = getFirestore(app);
    assert.ok(db instanceof admin('@google-cloud/firestore').Firestore);
    const query = db.collection('books').where(Filter.or(
      Filter.where('primary','in',['one','two']),
      Filter.where('visible','==',true)
    ));
    assert.equal(query.toProto().structuredQuery.where.compositeFilter.op,'OR');
    assert.equal(db.doc('lessons/one').id,'one');
  } finally { await deleteApp(app); }
  execFileSync(process.execPath,[require.resolve('./signed-urls.cjs'),process.argv[2]],{stdio:'inherit'});
}
run().catch(error=>{console.error(error);process.exitCode=1;});
