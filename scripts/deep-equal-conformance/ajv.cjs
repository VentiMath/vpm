'use strict';
// The Functions override reaches Ajv's generated validators as well as the
// Firebase and Firestore clients. Check both equal and unequal object branches.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const {owner} = require('../google-http-conformance/installed.cjs');
const root = createRequire(path.resolve(process.argv[2], 'package.json'));
const ajv = owner(root, 'ajv');
for (const source of [ajv, owner(root, 'firebase-admin'), owner(root, '@google-cloud/firestore')]) {
  assert.equal(source('fast-deep-equal/package.json').name, 'vfast-deep-equal');
}
const Ajv = root('ajv');
const validator = new Ajv();
const original = {name: 'writeup', metadata: {pages: [1, 2], visible: true}};
const reordered = {metadata: {visible: true, pages: [1, 2]}, name: 'writeup'};
const different = {...original, metadata: {pages: [1, 3], visible: true}};
for (const schema of [{const: original}, {enum: [false, null, original]}]) {
  const validate = validator.compile(schema);
  assert(validate(reordered));
  assert(!validate(different));
}
const unique = validator.compile({type: 'array', uniqueItems: true});
assert(!unique([original, reordered]));
assert(unique([original, different]));
