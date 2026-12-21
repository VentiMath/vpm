'use strict';
// Compare a local audit to an installed baseline. Keep source and edition data local.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [file, baseline, textFile, candidate] = process.argv.slice(2);
assert(file && baseline && textFile, 'Usage: audit-notation.cjs AUDIT_JSON VLX_039_DIRECTORY LABELS_JSON [CANDIDATE_DIRECTORY]');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const rows = read(file), referenceText = read(textFile);
const old = require(path.resolve(baseline));
const load = candidate ? (name = 'index') => require(path.resolve(candidate, name + '.cjs')) : require('./load.cjs');
const current = load(), {renderPng} = load('png');
const groups = {
  states: 'ket bra braket',
  logicAndCardinals: 'aleph Vdash vDash',
  arrows: 'hookrightarrow xmapsto xrightarrow xleftarrow xhookrightarrow rightrightarrows mapsfrom',
  calculus: 'oint odif pdv',
  diagrams: 'Qcircuit xymatrix',
  alignmentAndReferences: 'vdotswithin intertext label multirow alignat* renewcommand Cref cline',
  otherNotation: 'coloneqq coloneq smile sqcup prec amalg check supsetneq bigsqcup varprojlim varinjlim smallsetminus Pr mathbf coprod nexists dotsm',
};
const byCommand = new Map(Object.entries(groups).flatMap(([name, keys]) => keys.split(' ').map(k => [k, name])));
const counts = {}, affected = [], unique = new Set(), sections = new Set();
let unchanged = 0, withReferences = 0;
for (const [index, {tex, display, unitId}] of rows.entries()) {
  let before;
  try {
    before = old.renderMath(tex, {display});
  } catch (error) {
    if (!(error instanceof old.VlxError)) throw error;
    const name = byCommand.get(error.message.split(' ').pop().replace(/^\\/, ''));
    assert(name, 'Unclassified baseline failure in row ' + index);
    counts[name] = (counts[name] || 0) + 1;
  }
  if (before) {
    assert.deepEqual(current.renderMath(tex, {display}), before, 'Changed previously rendered row ' + index);
    unchanged++;
    continue;
  }
  let options = {display};
  try {
    current.renderMath(tex, options);
  } catch (error) {
    assert.equal(error.code, 'UNDEFINED_REFERENCE', 'Unexpected failure in row ' + index);
    options = {display, referenceText};
    withReferences++;
  }
  assert.equal(current.renderMath(tex, options).tex, tex);
  affected.push({tex, options});
  unique.add(tex);
  sections.add(unitId);
}
assert(affected.length && unchanged + affected.length === rows.length);

// Measure full renders only. An exception in the baseline is not a timing control.
function batch() {
  let length = 0;
  for (const {tex, options} of affected) length += current.renderMath(tex, options).html.length;
  return length;
}
const length = batch();
for (let i = 0; i < 4; i++) assert.equal(batch(), length);
const samples = Array.from({length: 15}, () => {
  const start = performance.now(), size = batch(), elapsed = performance.now() - start;
  assert.equal(size, length);
  return elapsed;
}).sort((a, b) => a - b);

(async () => {
  const renderer = current.createRenderer({cacheEntries: 0});
  let pngs = 0;
  for (const {tex, options} of affected) {
    const {data, width, height} = await renderPng(renderer, tex, {...options, scale: 1.5});
    assert(width > 0 && height > 0 && data[0] === 137 && data[1] === 80);
    pngs++;
  }
  console.log(JSON.stringify({
    runtime: process.versions.bun ? 'Bun ' + process.versions.bun : 'Node ' + process.versions.node,
    rows: rows.length, unchanged, recovered: affected.length, withReferences, uniqueSources: unique.size,
    sections: sections.size, display: affected.filter(item => item.options.display).length,
    firstFailure: counts, pngs, uncachedBatchMedianMs: Number(samples[7].toFixed(2)),
  }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
