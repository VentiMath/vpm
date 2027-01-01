'use strict';
const {createRequire} = require('node:module');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
require('./installed-caller.cjs');

async function verifyClient(parent) {
  const gax = createRequire(parent.resolve('google-gax'));
  const grpc = gax('@grpc/grpc-js');
  const manifest = gax('@grpc/grpc-js/package.json');
  assert.equal(manifest.name,'vgrpc-js');
  const base = path.dirname(gax.resolve('@grpc/grpc-js/package.json'));
  const esm = await import(pathToFileURL(path.resolve(base,manifest.exports['.'].import)));
  assert.equal(esm.Client,grpc.Client);
  assert.equal(esm.Metadata,grpc.Metadata);
  assert.equal(grpc.Server,undefined);
  assert.deepEqual(fs.readdirSync(path.join(base,'build/src')).sort(),
    ['call-credentials.js','metadata.js','stream-decoder.js']);
  assert.equal(manifest.dependencies,undefined);
  const schema = createRequire(root.resolve('@google-cloud/firestore'))('../protos/v1.json');
  const service = grpc.loadPackageDefinition(gax('@grpc/proto-loader').fromJSON(schema));
  const client = new service.google.firestore.v1.Firestore('127.0.0.1:1',grpc.credentials.createInsecure());
  try {
    assert.ok(client instanceof grpc.Client);
    assert.equal(typeof client.getDocument,'function');
    assert.equal(typeof client.listen,'function');
    assert.equal(typeof client.write,'function');
  } finally { client.close(); }
}

Promise.all([root,createRequire(root.resolve('@google-cloud/firestore-api'))].map(verifyClient))
  .catch(error => {console.error(error);process.exitCode=1;});
