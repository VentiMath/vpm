'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {createRequire} = require('node:module');
const config = require('./release.cjs');

function graph(dir, manifest, {bundledOnly = false} = {}) {
  const load = createRequire(path.resolve(dir, 'package.json'));
  const visited = new Set();
  const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  function visit(from, specifier, name) {
    const file = from.resolve(specifier + '/package.json');
    if (visited.has(file)) return;
    const item = manifest.packages.find(entry => entry.name === name);
    const meta = JSON.parse(fs.readFileSync(file));
    assert.equal(meta.name, name, file);
    assert.equal(meta.version, item.version, file);
    assert.equal(digest(file), item.packageJsonSHA256, file);
    for (const [src, hash] of Object.entries(item.sourceFiles)) {
      assert.equal(digest(path.resolve(path.dirname(file), src)), hash, src);
    }
    visited.add(file);
    for (const dep of Object.keys(item.dependencies)) visit(createRequire(file), dep, dep);
  }
  const google = createRequire(load.resolve('google-auth-library'));
  visit(createRequire(google.resolve('./gtoken/jwsSign')), 'jws', 'vjws');
  const hosts = [['firebase-admin/auth', 'jsonwebtoken'], ['google-auth-library', 'jws']];
  if (!bundledOnly) hosts.push(['gtoken', 'jws']);
  for (const [host, spec] of hosts) {
    visit(createRequire(load.resolve(host)), spec, config.overrides[spec]);
  }
  const names = [...visited].map(file => JSON.parse(fs.readFileSync(file)).name);
  assert.deepEqual([...new Set(names)].sort(), [...config.names].sort());
}
module.exports = ({dir, manager, manifest, consumer, local, published, run}) => {
  const npm = manager === 'npm';
  const overrides = published ? consumer.overrides : {};
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({private: true, dependencies: config.host, overrides}));
  const flags = npm ? ['--no-audit', '--no-fund', '--ignore-scripts', '--omit=optional'] : ['--ignore-scripts', '--omit=optional'];
  const lock = path.join(dir, npm ? 'package-lock.json' : 'bun.lock');
  const modules = path.join(dir, 'node_modules');
  const check = () => {
    // Before publishing, the GitHub URLs inside these tarballs do not exist.
    // Substitute the unmodified archives at the exact host import locations.
    // Public checks always use the package managers' own resolutions.
    if (!published) {
      for (const [name, asset] of Object.entries(local)) {
        const target = path.join(modules, name);
        fs.mkdirSync(target, {recursive: true});
        run('tar', ['-xzf', asset.slice(5), '--strip-components=1', '-C', target], dir);
      }
      for (const [specifier, name] of Object.entries(config.overrides)) {
        const target = path.join(modules, specifier);
        fs.rmSync(target, {recursive:true, force:true});
        fs.symlinkSync(name, target, 'dir');
      }
    }
    graph(dir, manifest);
    for (const runtime of ['node', 'bun']) run(runtime, [path.join(__dirname, 'consumer.cjs'), dir], dir);
  };
  run(manager, ['install', ...flags], dir);
  const original = fs.readFileSync(lock);
  if (published) for (const asset of manifest.packages) assert.ok(original.includes(asset.url), asset.name);
  check();
  fs.rmSync(modules, {recursive:true, force:true});
  run(manager, npm ? ['ci', ...flags] : ['install', '--frozen-lockfile', ...flags], dir);
  assert.deepEqual(fs.readFileSync(lock), original);
  check();
  console.log(manager, published ? 'public URL overrides' : 'staged archives',
    'passed fresh and frozen Firebase Admin, JWTAccess and GoogleToken calls on Node and Bun');
};
module.exports.graph = graph;
