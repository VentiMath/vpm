'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {root, compiler} = require('../../../scripts/platform-types.cjs');

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vtype-fest-bench-'));
const tsc = compiler();
const controls = path.join(root, 'scripts/type-fest-conformance');
const target = path.join(__dirname, '..');
const upstream = path.join(controls, 'node_modules/type-fest-app');
const median = data => {
  const sorted = [...data].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return (sorted[middle] + sorted[sorted.length - 1 - middle]) / 2;
};
const workloads = {
  application: {strict: false, skipLibCheck: true},
  strict: {strict: true, skipLibCheck: false},
};

// Both trees have exactly the same imports, filenames and patch assignments.
// Only the package behind the local "types-under-test" name differs.
function prepare(dir, source) {
  fs.mkdirSync(path.join(dir, 'node_modules'), {recursive: true});
  fs.symlinkSync(source, path.join(dir, 'node_modules/types-under-test'), 'junction');
  for (let i = 0; i < 29; i++) {
    const entry = 'types-under-test' + (i < 27 ? '' : '/source/partial-deep');
    fs.writeFileSync(path.join(dir, 'patch-' + i + '.ts'), `
import type {PartialDeep} from '${entry}';
type Nav = {id: string; children: Nav[]; select: (id: string) => void};
type Model = {
  key: ${i}; updated: Date;
  settings: {layout: {width: number; compact: boolean}; palette: {light: string; dark: string}};
  label: {title: string; category: 'training' | 'contest'};
  navigation: Nav;
};
export const update: PartialDeep<Model> = {
  key: ${i}, settings: {layout: {width: ${i + 500}}, palette: {dark: 'black'}},
  label: {category: 'contest'}, navigation: {children: [], select: id => id.toUpperCase()}
};
`);
  }
  for (const [name, flags] of Object.entries(workloads)) {
    fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify({
      compilerOptions: {
        target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler',
        types: [], lib: ['ESNext'], noEmit: true, ...flags,
      }, include: ['*.ts'],
    }));
  }
}

function measure(name, variant) {
  const start = performance.now();
  const out = execFileSync(process.execPath, [
    tsc.path, '-p', name + '.json', '--extendedDiagnostics', '--pretty', 'false',
  ], {cwd: path.join(work, variant), encoding: 'utf8'});
  const wallMs = performance.now() - start;
  const metric = label => {
    const match = out.match(new RegExp('^' + label + ':\\s+([\\d.]+)', 'm'));
    assert.ok(match, 'Missing TypeScript diagnostic ' + label);
    return Number(match[1]);
  };
  return {
    variant, wallMs, files: metric('Files'), instantiations: metric('Instantiations'),
    memoryK: metric('Memory used'), checkMs: metric('Check time') * 1000,
  };
}

const report = {
  recorded: new Date().toISOString(), typescript: tsc.version,
  node: process.version, platform: process.platform + '/' + process.arch, cpu: os.cpus()[0].model,
  baseline: require(path.join(upstream, 'package.json')).version,
  candidate: require('../package.json').version, workloads, sha256: {}, samples: {},
};
assert.equal(report.baseline, '4.40.0');
for (const file of [__filename, path.join(target, 'index.d.ts'), path.join(target, 'source/partial-deep.d.ts'),
  path.join(target, 'package.json'), path.join(controls, 'package-lock.json')]) {
  report.sha256[path.relative(root, file)] = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
try {
  prepare(path.join(work, 'A'), upstream);
  prepare(path.join(work, 'B'), target);
  for (const name of Object.keys(workloads)) {
    measure(name, 'A');
    measure(name, 'B');
    const pairs = report.samples[name] = ['AB', 'BA', 'AA', 'BA', 'AB', 'AA'].map(order =>
      [...order].map(v => measure(name, v)));
    const controls = pairs.filter(([a, b]) => a.variant === b.variant);
    const comparisons = pairs.filter(([a, b]) => a.variant !== b.variant);
    const summary = {};
    for (const v of ['A', 'B']) {
      const samples = comparisons.flat().filter(row => row.variant === v);
      summary[v] = Object.fromEntries(['wallMs', 'checkMs', 'memoryK', 'files', 'instantiations']
        .map(metric => [metric, median(samples.map(row => row[metric]))]));
    }
    console.log(name, summary, 'AA max absolute wall difference (%)',
      Math.max(...controls.map(([a, b]) => Math.abs((a.wallMs - b.wallMs) / a.wallMs))) * 100);
  }
  fs.writeFileSync(path.join(__dirname, 'samples.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  fs.rmSync(work, {recursive: true, force: true});
}
