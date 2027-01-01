'use strict';
const verify = require('../check-sdk-install.cjs');
function callers(root, bind, owner) {
  for (const parent of [root,owner(root,'@google-cloud/firestore-api')]) {
    const gax = owner(parent,'google-gax');
    bind(gax,['@grpc/proto-loader','proto3-json-serializer']);
    bind(owner(gax,'@grpc/grpc-js'),['@grpc/proto-loader']);
  }
}
module.exports = verify(require('./release.cjs'),callers,require.resolve('./installed-caller.cjs'));
