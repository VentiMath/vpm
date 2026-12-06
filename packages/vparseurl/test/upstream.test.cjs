'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { describe, it } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, 'fixtures/upstream-test.js.txt'), 'utf8');
const provenance = require('../PROVENANCE.json');
assert.equal(createHash('sha256').update(source).digest('hex'), provenance.upstreamTests.sha256);
const parser = require(process.env.VPM_PARSEURL_ENTRY || '..');
// Execute every original assertion. Only the module entry and test globals are
// supplied by this adapter; the fixture text stays unchanged.
vm.runInNewContext(source, {describe, it, require(name) { return name === '..' ? parser : require(name); }}, {filename: 'parseurl-1.3.3/test/test.js'});
