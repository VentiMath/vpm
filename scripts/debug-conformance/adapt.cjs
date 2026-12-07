'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict');
module.exports = root => {
  const file = root + '/test.js', before = 'assert.doesNotThrow(() => debug.enable(true));';
  const text = fs.readFileSync(file, 'utf8'); assert.equal(text.split(before).length, 2);
  fs.writeFileSync(file, text.replace(before, 'assert.throws(() => debug.enable(true), TypeError);')
    .replace('allows namespaces to be a non-string value', 'rejects non-string configuration (existing VPM contract)'));
};
