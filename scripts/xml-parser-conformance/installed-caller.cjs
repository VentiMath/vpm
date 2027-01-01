'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const root = process.argv[2];
const consumer = createRequire(path.join(root, 'package.json'));
const storage = createRequire(consumer.resolve('@google-cloud/storage'));
const xml = storage('fast-xml-parser');
const parser = createRequire(storage.resolve('fast-xml-parser'));
assert.equal(storage('fast-xml-parser/package.json').name, 'vfast-xml-parser');
assert.equal(xml.XMLBuilder, parser('vfast-xml-builder'));
assert.equal(xml.XMLValidator.validate('<r/><s/>').err.code, 'InvalidXml');
assert.deepEqual(new xml.XMLParser().parse('<r>12.5</r>', true), {r: 12.5});
const {TransferManager} = consumer('@google-cloud/storage');
require('./multipart.cjs')(TransferManager, root).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
