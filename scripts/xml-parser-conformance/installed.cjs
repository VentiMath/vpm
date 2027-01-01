'use strict';
const verify = require('../check-sdk-install.cjs');
function hosts(root, host, owner) {
  host(owner(root, '@google-cloud/storage'), ['fast-xml-parser']);
}
module.exports = verify(require('./release.cjs'), hosts, require.resolve('./installed-caller.cjs'));
