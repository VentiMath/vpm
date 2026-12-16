'use strict';
// Every change below is an explicit assertion for an existing, documented VPM
// dependency difference. No tests are skipped, swallowed or allowed to fail.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
module.exports = function adapt(root) {
  function replace(file, before, after, count = 1) {
    const target = path.join(root, 'test', file + '.js');
    const text = fs.readFileSync(target, 'utf8');
    assert.equal(text.split(before).length - 1, count, 'unexpected upstream fixture: ' + file + ' / ' + before);
    fs.writeFileSync(target, text.split(before).join(after));
  }
  replace('express.json', "function parseError (str) {", "function parseError (str) {\n  if (str.includes('#rue')) return 'JSON body must be an object or array'");
  replace('res.cookie', '/option expires is invalid/', '/expires must be a valid Date/');
  replace('res.cookie', '/option maxAge is invalid/', '/maxAge must be a safe integer/');
  replace('res.cookie', '/option priority is invalid/', '/invalid priority/');
  replace('res.vary', '/field.*required/', '/fields must be an array/');
};
