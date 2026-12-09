'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process'),
  { createHash } = require('node:crypto'),
  { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '../..'),
  upstream = process.argv.includes('--upstream'),
  fixture = require('./fixture.json');
const archive =
  __dirname + '/' + fixture.package + '-' + fixture.version + '.tar.gz';
assert.equal(
  createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),
  fixture.sha256,
);
const temporary = fs.mkdtempSync(
  path.join(os.tmpdir(), 'v' + fixture.package + '-conformance-'),
);
try {
  const tar = spawnSync(
    'tar',
    ['-xzf', archive, '--strip-components=1', '-C', temporary],
    { encoding: 'utf8' },
  );
  assert.equal(tar.status, 0, tar.stderr);
  fs.symlinkSync(
    __dirname + '/node_modules',
    temporary + '/node_modules',
    'dir',
  );
  const selected =
    process.env[
      'VPM_' + fixture.package.toUpperCase().replaceAll('-', '_') + '_ENTRY'
    ] || root + '/packages/v' + fixture.package;
  const entry = upstream
    ? require.resolve(fixture.package)
    : selected + '/index.js';
  for (const file of fs
    .readdirSync(temporary + '/src')
    .filter((f) => f.endsWith('.spec.ts'))) {
    let text = fs
      .readFileSync(temporary + '/src/' + file, 'utf8')
      .replace(/from (['"])vitest\1/g, 'from "./harness.mjs"')
      .replace(
        /from (['"])\.\/index\.js\1/g,
        'from ' + JSON.stringify(pathToFileURL(entry).href),
      );
    if (
      !upstream &&
      !process.argv.includes('--unadapted') &&
      fs.existsSync(__dirname + '/adapt.cjs')
    )
      text = require('./adapt.cjs')(file, text);
    fs.writeFileSync(temporary + '/src/' + file.replace(/\.ts$/, '.mts'), text);
  }
  fs.copyFileSync(__dirname + '/harness.mjs', temporary + '/src/harness.mjs');
  const reportFile = temporary + '/report.json';
  const result = spawnSync(
    process.execPath,
    [
      __dirname + '/node_modules/mocha/bin/mocha.js',
      '--reporter',
      'json',
      '--reporter-option',
      'output=' + reportFile,
      '--timeout',
      '3000',
      '--exit',
      'src/*.spec.mts',
    ],
    {
      cwd: temporary,
      encoding: 'utf8',
      timeout: 180000,
      maxBuffer: 2 * 1024 * 1024,
    },
  );
  if (result.error) throw result.error;
  if (!fs.existsSync(reportFile))
    throw Error(result.stderr + '\n' + result.stdout);
  const report = JSON.parse(fs.readFileSync(reportFile));
  if (process.env.OUTPUT) fs.copyFileSync(reportFile, process.env.OUTPUT);
  console.log(
    JSON.stringify({
      runtime: process.version,
      bun: process.versions.bun,
      target: (upstream ? '' : 'v') + fixture.package,
      ...report.stats,
    }),
  );
  for (const failure of report.failures)
    console.log(failure.fullTitle + '\n' + failure.err.message);
  process.exitCode = result.status;
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
