'use strict';

// Run in a fresh process for each actual Functions install, without patching
// module resolution. Neither signature check contacts a cloud service.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const {createHash,generateKeyPairSync,verify} = require('node:crypto');

function checkV4(url, email, key) {
  const params = url.searchParams;
  assert.equal(params.get('X-Goog-Algorithm'), 'GOOG4-RSA-SHA256');
  assert.equal(params.get('X-Goog-SignedHeaders'), 'host');
  const scope = params.get('X-Goog-Credential');
  assert.ok(scope.startsWith(email + '/'));
  assert.match(scope, /\/\d{8}\/auto\/storage\/goog4_request$/);
  const query = Array.from(params)
    .filter(([name]) => name !== 'X-Goog-Signature')
    .map(([name,value]) => name + '=' + encodeURIComponent(value)).sort().join('&');
  const request = ['GET',url.pathname,query,'host:' + url.host + '\n','host','UNSIGNED-PAYLOAD'].join('\n');
  const payload = ['GOOG4-RSA-SHA256',params.get('X-Goog-Date'),scope.slice(email.length+1),
    createHash('sha256').update(request).digest('hex')].join('\n');
  assert.ok(verify('RSA-SHA256', Buffer.from(payload), key, Buffer.from(params.get('X-Goog-Signature'),'hex')));
}

async function run(root) {
  const load = createRequire(path.resolve(root,'package.json'));
  const {Storage,Bucket} = load('@google-cloud/storage');
  const {initializeApp,cert,deleteApp} = load('firebase-admin/app');
  const {getStorage} = load('firebase-admin/storage');
  const projectId = 'fixture-project', bucketName = 'fixture-documents';
  const email = 'test@fixture-project.iam.gserviceaccount.com';
  const {privateKey,publicKey} = generateKeyPairSync('rsa', {
    modulusLength:2048, privateKeyEncoding:{type:'pkcs8',format:'pem'}
  });
  const app = initializeApp({projectId, storageBucket:bucketName,
    credential:cert({projectId,clientEmail:email,privateKey})});
  try {
    const direct = new Storage({projectId, credentials:{client_email:email,private_key:privateKey}});
    for (const bucket of [direct.bucket(bucketName),getStorage(app).bucket()]) {
      assert.ok(bucket instanceof Bucket);
      const file = bucket.file('receipts/élève 3.pdf');
      const read = {action:'read',expires:Date.now()+3600000};
      const url = new URL((await file.getSignedUrl(read))[0]);
      assert.equal(url.host,'storage.googleapis.com');
      assert.equal(url.pathname,'/fixture-documents/receipts/%C3%A9l%C3%A8ve%203.pdf');
      assert.equal(url.searchParams.get('GoogleAccessId'), email);
      const expiry = url.searchParams.get('Expires');
      assert.ok(Math.abs(Number(expiry)*1000-read.expires)<1000);
      const canonical = ['GET','','',expiry,url.pathname].join('\n');
      assert.ok(verify('RSA-SHA256', Buffer.from(canonical), publicKey, Buffer.from(url.searchParams.get('Signature'),'base64')));
      const v4 = new URL((await file.getSignedUrl({...read, version:'v4'}))[0]);
      assert.equal(v4.pathname,url.pathname);
      checkV4(v4,email,publicKey);
    }
  } finally { await deleteApp(app); }
  console.log('Verified default and V4 signed reads on direct Storage and Firebase Admin buckets');
}
run(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
