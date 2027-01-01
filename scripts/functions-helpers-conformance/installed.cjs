'use strict';
const verify = require('../check-sdk-install.cjs');

function hosts(root, host, owner) {
  host(owner(root,'@google-cloud/functions-framework'), ['read-package-up','minimist']);
  const storage = owner(root,'@google-cloud/storage');
  host(storage, ['p-limit','html-entities']);
  host(owner(storage,'fast-xml-parser'), ['strnum']);
}

const config = require('./release.cjs');
const caller = require.resolve('./installed-caller.cjs');
module.exports = verify(config, hosts, caller);

// When the XML release is present, its own verifier checks both number
// packages against that release's URLs and hashes.
module.exports.withXml = verify({
  ...config, names: config.names.filter(name => name !== 'vstrnum' && name !== 'vanynum'),
}, (root, host, owner) => {
  host(owner(root, '@google-cloud/functions-framework'), ['read-package-up', 'minimist']);
  host(owner(root, '@google-cloud/storage'), ['p-limit', 'html-entities']);
}, caller);
