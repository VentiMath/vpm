'use strict';
const verify = require('../check-sdk-install.cjs');
function hosts(root, bind, owner) {
  bind(owner(root,'@google-cloud/firestore'),['google-gax','@opentelemetry/api']);
  bind(owner(root,'@google-cloud/firestore-api'),['google-gax']);
  for (const name of ['firebase-admin','@google-cloud/storage'])
    bind(owner(root,name),['google-auth-library']);
}
module.exports = verify(require('./release.cjs'),hosts,require.resolve('./installed-caller.cjs'));
