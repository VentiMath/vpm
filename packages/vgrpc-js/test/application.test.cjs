'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const grpc = require('../client-runtime/application.cjs');

test('application exports have no server or diagnostic surface', async () => {
  const esm = await import('../client-runtime/application.mjs');
  for (const key of Object.keys(grpc)) assert.equal(esm[key],grpc[key],key);
  for (const key of ['Server','ServerCredentials','experimental','getChannelzHandlers']) {
    assert.equal(key in grpc,false);
  }
});

test('client protocol numbers round-trip and agree with the workspace API', () => {
  const control = require('../build/src/index.js');
  for (const key of ['status','logVerbosity','compressionAlgorithms','connectivityState','propagate']) {
    const codes = grpc[key];
    assert.deepEqual(codes,control[key]);
    for (const [symbol,code] of Object.entries(codes)) {
      if (typeof code === 'number') assert.equal(codes[code],symbol);
    }
  }
  assert.equal(grpc.status.UNAVAILABLE,14);
  assert.equal(grpc.propagate.DEFAULTS,65535);
  assert.equal(grpc.compressionAlgorithms.gzip,2);
  assert.equal(grpc.connectivityState.READY,2);
});
