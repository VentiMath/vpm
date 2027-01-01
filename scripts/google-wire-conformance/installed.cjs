'use strict';
const assert = require('node:assert/strict');
const verify = require('../check-sdk-install.cjs');

function hosts(root, bind, owner) {
  for (const name of ['firebase-functions','@google-cloud/firestore']) {
    bind(owner(root,name), ['protobufjs']);
  }
  const loaderPaths = new Set();
  for (const parent of [root,owner(root,'@google-cloud/firestore-api')]) {
    const gax = owner(parent,'google-gax');
    bind(gax,['protobufjs']);
    bind(owner(gax,'proto3-json-serializer'),['protobufjs']);
    for (const source of [root,gax,owner(gax,'@grpc/grpc-js')]) {
      const loader = owner(source,'@grpc/proto-loader');
      const entry = loader.resolve('./package.json');
      if (loaderPaths.has(entry)) continue;
      loaderPaths.add(entry);
      bind(loader,['protobufjs','long','lodash.camelcase']);
    }
  }
  assert.ok(loaderPaths.size);
}
module.exports = verify(require('./release.cjs'),hosts,require.resolve('./installed-caller.cjs'));
