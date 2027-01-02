'use strict';
const verify = require('../check-sdk-install.cjs');
const config = require('./release.cjs');

function hosts(root, bind, owner) {
  const framework = owner(root, '@google-cloud/functions-framework');
  bind(framework, Object.keys(config.overrides));
}

module.exports = verify(config, hosts, require.resolve('./installed-host.cjs'));
