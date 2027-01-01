'use strict';
const verify = require('../check-sdk-install.cjs');
function hosts(withClient) {
  return (root, bind, owner) => {
    for (const parent of [root,owner(root,'@google-cloud/firestore-api')]) {
      const gax = owner(parent,'google-gax');
      bind(gax,['@grpc/proto-loader','proto3-json-serializer']);
      if (withClient) bind(gax,['@grpc/grpc-js']);
      else bind(owner(gax,'@grpc/grpc-js'),['@grpc/proto-loader']);
    }
  };
}
module.exports = verify(require('./release.cjs'),hosts(false),require.resolve('./installed-caller.cjs'));
module.exports.withClient = verify(require('./client-release.cjs'),hosts(true),require.resolve('./client-caller.cjs'));
