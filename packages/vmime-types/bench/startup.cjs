'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process'), { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const locations = { upstream: path.resolve(root, '../../scripts/mime-types-conformance/node_modules/mime-types'), vpm: root };
if (process.argv[2] === '--worker') {
  const start = performance.now();
  const api = require(locations[process.argv[3]]);
  const nanoseconds = (performance.now() - start) * 1e6;
  assert.equal(api.lookup('js'), 'text/javascript');
  assert.equal(Object.keys(api.types).length, 1239);
  console.log(JSON.stringify({ nanoseconds, pid: process.pid }));
} else {
  require('../../../scripts/bench-process.cjs').supportedRuntime(process.versions);
  const median = values => {
    const sorted = values.toSorted((a,b) => a-b), middle = sorted.length >> 1;
    return (sorted[middle] + sorted[(sorted.length-1) >> 1]) / 2;
  };
  const files = ['index.js','catalog.cjs','header.cjs','package.json','bench/startup.cjs',
    '../vmime-db/index.js','../vmime-db/db.json','test/fixtures/mime-types-3.0.2/index.js',
    'test/fixtures/mime-types-3.0.2/mimeScore.js','../../scripts/mime-types-conformance/package-lock.json'];
  const hashes = () => Object.fromEntries(files.map(file => [file,createHash('sha256').update(fs.readFileSync(path.resolve(root,file))).digest('hex')]));
  const before = hashes(), pairs = [];
  for (const control of [false,true]) for (let pair=0;pair<(control?10:20);pair++) {
    const order = pair%2 ? ['vpm','upstream'] : ['upstream','vpm'], result={control,first:order[0]};
    for (const variant of order) {
      const run = spawnSync(process.execPath,[__filename,'--worker',control?'upstream':variant],{encoding:'utf8',timeout:10000});
      assert.equal(run.status,0,run.stderr);
      result[variant]=JSON.parse(run.stdout);
    }
    pairs.push(result);
  }
  assert.deepEqual(hashes(),before,'Sources changed during measurements');
  const measured=pairs.filter(p=>!p.control), controls=pairs.filter(p=>p.control);
  const ratio=p=>100*(p.vpm.nanoseconds/p.upstream.nanoseconds-1);
  const report={recordedAt:new Date().toISOString(),runtime:process.versions,hashes:before,
    methodology:'One first require per fresh process including catalog loading; 20 balanced comparison pairs and 10 identical-upstream control pairs. No process startup time is included. Filesystem caches are warm; no samples are trimmed. These measurements do not include application initialization.',pairs,
    summary:{upstream_ms:median(measured.map(p=>p.upstream.nanoseconds))/1e6,vpm_ms:median(measured.map(p=>p.vpm.nanoseconds))/1e6,
      median_change_pct:median(measured.map(ratio)),control_median_change_pct:median(controls.map(ratio)),
      comparison_range_pct:[Math.min(...measured.map(ratio)),Math.max(...measured.map(ratio))],control_range_pct:[Math.min(...controls.map(ratio)),Math.max(...controls.map(ratio))]}};
  if(process.env.OUTPUT)fs.writeFileSync(process.env.OUTPUT,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report.summary));
}
