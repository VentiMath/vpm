'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const expected = fs.readFileSync(path.join(root, '.bun-version'), 'utf8').trim();
assert.match(expected, /^\d+\.\d+\.\d+$/);
assert.equal(require('../package.json').packageManager, 'bun@' + expected,
  'packageManager must match .bun-version');
const actual = process.versions.bun ?? execFileSync('bun', ['--version'], {encoding: 'utf8'}).trim();
assert.equal(actual, expected, `Use Bun ${expected}, matching CI; found ${actual}`);

const workflows = path.join(root, '.github/workflows');
let count = 0;
for (const file of fs.readdirSync(workflows)) {
  const text = fs.readFileSync(path.join(workflows, file), 'utf8');
  // Check each setup step independently, including steps with a name before uses.
  for (const step of text.split(/^\s*-\s+/m)) {
    if (!/^\s*uses:\s*oven-sh\/setup-bun@/m.test(step)) continue;
    assert.match(step, /^\s*bun-version-file:\s*\.bun-version\s*$/m, file + ': read Bun from .bun-version');
    assert.doesNotMatch(step, /^\s*bun-version:/m, file + ': remove the duplicate Bun pin');
    count++;
  }
}
assert.ok(count, 'No Bun setup steps found');
console.log(`Bun ${expected}: local executable, packageManager and ${count} workflow steps agree.`);
