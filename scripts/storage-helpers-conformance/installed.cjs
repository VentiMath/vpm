'use strict';
const verify = require('../check-sdk-install.cjs');
function hosts(root, host, owner) {
  const storage = owner(root, '@google-cloud/storage');
  host(storage, ['@google-cloud/projectify', '@google-cloud/promisify', 'duplexify', 'mime']);
  const gax = [root, owner(root, '@google-cloud/firestore-api')].map((load) => owner(load, 'google-gax'));
  for (const load of gax) host(load, ['duplexify']);
  for (const parent of [root, storage, ...gax]) host(owner(parent, 'google-auth-library'), ['base64-js']);
  for (const consumer of ['@google-cloud/firestore', 'firebase-admin', 'ajv'])
    host(owner(root, consumer), ['fast-deep-equal']);
}
module.exports = verify(require('./release.cjs'), hosts, require.resolve('./installed-caller.cjs'));
