'use strict';
// Test-only comparison adapter: current APIs plus the actual Express baseline.
const legacy = require('./fixtures/cookie-0.7.2.cjs');
module.exports = {
  ...require('./fixtures/cookie-2.0.2.mjs'),
  parse: legacy.parse,
  serialize: legacy.serialize,
};
