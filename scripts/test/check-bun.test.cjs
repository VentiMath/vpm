'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

test('each Bun setup step reads the workspace version, including named steps', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpm-bun-pin-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const script = path.join(dir, 'scripts/check-bun.cjs');
  const workflow = path.join(dir, '.github/workflows/fixture.yml');
  fs.mkdirSync(path.dirname(script));
  fs.mkdirSync(path.dirname(workflow), {recursive: true});
  fs.copyFileSync(path.join(__dirname, '../check-bun.cjs'), script);
  const {packageManager} = require('../../package.json');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({packageManager}));
  fs.writeFileSync(path.join(dir, '.bun-version'), packageManager.slice(4) + '\n');
  function check(secondPin) {
    fs.writeFileSync(workflow, `steps:
  - uses: oven-sh/setup-bun@v2
    with:
      bun-version-file: .bun-version
  - name: Install Bun
    uses: oven-sh/setup-bun@v2
    with:
      ${secondPin}
  - run: bun test
`);
    return spawnSync(process.execPath, [script], {encoding: 'utf8'});
  }
  const valid = check('bun-version-file: .bun-version');
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /2 workflow steps agree/);
  for (const bad of ['', 'bun-version-file: other', 'bun-version: latest',
    'bun-version-file: .bun-version\n      bun-version: latest']) {
    const result = check(bad);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /fixture.yml/);
  }
});
