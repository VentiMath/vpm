'use strict';
// Read a local formula audit. Emit counts and timings only, never source text.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [file, baseline, candidate] = process.argv.slice(2);
assert(file && baseline, 'Usage: audit-fraktur.cjs AUDIT_JSON VLX_038_DIRECTORY [CANDIDATE_DIRECTORY]');
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
const released = require(path.resolve(baseline));
const current = require(candidate ? path.resolve(candidate) : '../../packages/vlx');
const target = 'Unsupported command \\mathfrak';
const sections = new Set(), recovered = [], unique = new Set();
let unchanged = 0, otherRecovered = 0, rejected = 0;

function render(api, {tex, display}) {
  try {
    return api.renderMath(tex, {display});
  } catch (error) {
    if (!(error instanceof api.VlxError)) throw error;
    return error.message;
  }
}

for (const [index, row] of rows.entries()) {
  const before = render(released, row), after = render(current, row);
  if (typeof before !== 'string') {
    assert.deepEqual(after, before, 'Changed previously rendered row ' + index);
    unchanged++;
    continue;
  }
  assert.equal(before, row.fail, 'Baseline mismatch on row ' + index);
  if (before === target) {
    assert.notEqual(typeof after, 'string', 'Still blocked on row ' + index);
    assert(after.mathml.includes('mathvariant="fraktur"'));
    sections.add(row.unitId);
    recovered.push(row);
    unique.add(JSON.stringify([row.tex, row.display]));
  } else if (typeof after !== 'string') otherRecovered++;
  else rejected++;
}
assert(recovered.length > 0, 'No Fraktur failures in this audit');

// The earlier release only threw for these cases. Measure completed renders
// in isolation, without comparing that work to the cost of throwing.
function batch() {
  let size = 0;
  for (const {tex, display} of recovered) size += current.renderMath(tex, {display}).html.length;
  return size;
}
const total = batch();
for (let i = 0; i < 4; i++) assert.equal(batch(), total);
const samples = Array.from({length: 15}, () => {
  const start = performance.now(), size = batch(), elapsed = performance.now() - start;
  assert.equal(size, total);
  return elapsed;
}).sort((a,b) => a-b);
console.log(JSON.stringify({
  runtime: process.versions.bun ? 'Bun ' + process.versions.bun : 'Node ' + process.versions.node,
  rows: rows.length, unchanged, frakturRecovered: recovered.length, sections: sections.size,
  uniqueFrakturInputs: unique.size, display: recovered.filter(row => row.display).length,
  otherRecovered, rejected, uncachedBatchMedianMs: Number(samples[7].toFixed(2)),
}, null, 2));
