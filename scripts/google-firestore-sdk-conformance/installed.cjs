'use strict';
const verify = require('../check-sdk-install.cjs');
function hosts(root, bind, owner) {
  bind(owner(root,'@google-cloud/firestore'),['google-gax','@opentelemetry/api']);
  bind(owner(root,'@google-cloud/firestore-api'),['google-gax']);
  for (const name of ['firebase-admin','@google-cloud/storage'])
    bind(owner(root,name),['google-auth-library']);
}
module.exports = verify(require('./release.cjs'),hosts,require.resolve('./installed-caller.cjs'));

function clients(root, bind, owner) {
  const admin = owner(root,'firebase-admin');
  bind(root,['@google-cloud/storage']);
  bind(admin,['@google-cloud/firestore','@google-cloud/storage','google-auth-library']);
}
module.exports.withClient = verify(require('./client-release.cjs'),clients,require.resolve('./client-caller.cjs'));
