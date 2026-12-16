'use strict';
// Extract data only. Every byte of the source fixture is pinned in UPSTREAM.json.
const assert = require('node:assert/strict');
const baseline = require('./upstream.cjs');
baseline.getCodec('utf8');
const sets = {
  shiftjis: ['shiftjis'], eucjp: ['eucjp'], cp936: ['cp936'],
  gbk: ['cp936','gbk-added'], gb18030: ['cp936','gbk-added'],
  cp949: ['cp949'], cp950: ['cp950'], big5hkscs: ['cp950','big5-added'],
};
module.exports = function catalog() {
  const records = Object.create(null);
  for (const [key, entry] of Object.entries(baseline.encodings)) {
    if (key.startsWith('_')) continue;
    if (typeof entry === 'string') records[key] = entry;
    else if (entry.chars) records[key] = { chars: entry.chars };
    else if (entry.table) {
      const tables = sets[key];
      assert.deepEqual(tables.flatMap(name => require('../encodings/tables/' + name + '.json')), entry.table());
      records[key] = { tables, additions: entry.encodeAdd || {}, exclude: entry.encodeSkipVals || [] };
    } else records[key] = { unicode: !!baseline.getCodec(key).bomAware };
  }
  return JSON.stringify(records, null, 2) + '\n';
};
if (require.main === module) process.stdout.write(module.exports());
