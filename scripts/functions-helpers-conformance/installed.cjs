'use strict';
const verify = require('../check-sdk-install.cjs');

function hosts(root, host, owner) {
  host(owner(root,'@google-cloud/functions-framework'), ['read-package-up','minimist']);
  const storage = owner(root,'@google-cloud/storage');
  host(storage, ['p-limit','html-entities']);
  host(owner(storage,'fast-xml-parser'), ['strnum']);
}

module.exports = verify(require('./release.cjs'), hosts, require.resolve('./installed-caller.cjs'));
