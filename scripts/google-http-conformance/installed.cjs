'use strict';
const assert = require('node:assert/strict');
const verify = require('../check-sdk-install.cjs');

function hosts(root, host, owner) {
  const storage = owner(root,'@google-cloud/storage');
  host(storage,['gaxios','@google-cloud/paginator','async-retry','retry-request','teeny-request']);
  host(owner(root,'gtoken'),['gaxios']);
  for (const auth of [owner(root,'google-auth-library'),owner(storage,'google-auth-library')]) {
    host(auth,['gaxios','gcp-metadata']);
  }
  for (const parent of [root,owner(root,'@google-cloud/firestore-api')]) {
    const gax = owner(parent,'google-gax');
    host(gax,['retry-request']);
    host(owner(gax,'google-auth-library'),['gaxios','gcp-metadata']);
    const native = gax('node-fetch/package.json');
    assert.equal(native.name,'node-fetch');
    assert.match(native.version,/^3\./);
  }
}

module.exports = verify(require('./release.cjs'), hosts, require.resolve('./installed-caller.cjs'));
