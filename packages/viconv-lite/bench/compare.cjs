'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const upstream = require('../test/upstream.cjs');
const cases = [];
function add(name, makeRun) {
  const expected = makeRun(upstream)();
  cases.push({name, make(file) { return makeRun(require(file)); },
    validate(result) { assert.deepEqual(result, expected); }});
}
for (const [encoding, text] of [
  ['utf8', 'Hello café 世界 💩'], ['utf16le', 'Hello café 世界 💩'],
  ['utf16be', 'Hello café 世界 💩'.repeat(64)], ['utf32be', 'Hello café 世界 💩'.repeat(64)],
  ['windows1251', 'Привет мир'.repeat(32)], ['gb18030', '你好 世界 💩'.repeat(32)],
]) {
  const bytes = upstream.encode(text, encoding);
  add(encoding + ' encode', api => () => api.encode(text, encoding));
  add(encoding + ' decode', api => () => api.decode(bytes, encoding));
}
add('three alias lookups', api => () => api.encodingExists('UTF-16LE') &&
  api.encodingExists('windows-1251') && api.encodingExists('Shift_JIS'));
const payload = Buffer.from(JSON.stringify({title: 'Geometry 💡', tags: ['é', '数学']}));
const parts = [payload.subarray(0, 21), payload.subarray(21)];
add('UTF-8 JSON body in two writes', api => () => {
  const decoder = api.getDecoder('utf-8');
  return decoder.write(parts[0]) + decoder.write(parts[1]) + (decoder.end() || '');
});
require('../../../scripts/bench-process.cjs').run({
  root, upstream: require.resolve('../test/upstream.cjs'), vpm: root, cases,
  files: ['index.js','lib','encodings','package.json','test/upstream.cjs','test/fixtures','bench/compare.cjs'],
}).catch(error => { console.error(error); process.exitCode = 1; });
