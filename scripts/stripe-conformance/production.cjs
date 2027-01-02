'use strict';
// Run on a production-only npm ci. Read the installed names as well as the
// lock, since Google's host key differs from the name in the archive.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const packages = require(path.join(root, 'package-lock.json')).packages;
const staged = new Set(['vfunctions-framework','vstripe']);
const seen = new Set();
const publicPrefix = 'https://github.com/VentiMath/vpm/releases/download/';
let published = 0;
for (const [key, item] of Object.entries(packages)) {
  if (!key || item.dev) continue;
  const dir = path.join(root, key);
  const {name, version} = require(path.join(dir, 'package.json'));
  assert.equal(version, item.version, key);
  assert.equal(name, item.name || key.split('node_modules/').pop(), key);
  assert.ok(name.startsWith('v') && !seen.has(name), key);
  seen.add(name);
  if (item.resolved.startsWith('file:')) {
    assert.ok(staged.has(name) && !process.argv.includes('--published'), key);
    const archive = fs.readFileSync(path.resolve(root, item.resolved.slice(5)));
    assert.equal(item.integrity, 'sha512-' + createHash('sha512').update(archive).digest('base64'), key);
  } else {
    assert.ok(item.resolved.startsWith(publicPrefix), key);
    assert.ok(item.resolved.endsWith('/' + name + '-' + version + '.tgz'), key);
    assert.match(item.integrity, /^sha512-/);
    published++;
  }
}
for (const name of [...staged, 'vfirebase-admin','vfirebase-functions','vexpress','vrouter']) {
  assert.ok(seen.has(name), name);
}
console.log(seen.size, 'distinct production packages,', published, 'public VPM URLs,', seen.size - published, 'local archives');
