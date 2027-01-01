'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
function sample(name, input, output = input) {
  const corpus = Array.from({length:64}, (_,i) => input+i);
  const expected = new Set(corpus.map((_,i) => output+i));
  return {name, async make(location) {
    const {default:normalize} = await import(location);
    let index = 0;
    return () => normalize(corpus[index++ % corpus.length]);
  }, validate(value) {assert.ok(expected.has(value));}};
}
run({root, upstream:path.resolve(root,'../../scripts/numbers-conformance/node_modules/anynum/anynum.js'),
  vpm:path.join(root,'index.js'),
  cases:[
    sample('ASCII decimal', '12345.67'),
    sample('Multipart key', 'parts/2027/January/upload-'),
    sample('Multilingual object name', '資料/雪/नमस्ते'),
    sample('Unicode minus and digits', '−१२३४.५६', '-1234.56'),
    sample('Non-BMP mathematical digits', '𝟎𝟏𝟐𝟑𝟜𝟝𝟞𝟡', '01234569'),
    sample('Dense mixed digits', '१२३४５６۷۸𝟡0'.repeat(350), '1234567890'.repeat(350)),
  ],
  files:['index.js','lib/data.js','bench/isolated.cjs','../../scripts/numbers-conformance/node_modules/anynum'],
}).catch(error => {console.error(error);process.exitCode=1;});
