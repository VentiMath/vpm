'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const config = require('./release.cjs');
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Find the importer's package even when its exports hide package.json.
function owner(load, name) {
  for (const root of load.resolve.paths(name)) {
    const file = path.join(root, name, 'package.json');
    if (fs.existsSync(file)) return createRequire(fs.realpathSync(file));
  }
  throw new Error('Missing host ' + name);
}

function graph(dir, manifest, stage = false) {
  dir = fs.realpathSync(dir);
  const root = createRequire(path.join(dir,'package.json'));
  const seen = new Set(), names = new Set();
  function check(load, specifier, name) {
    const file = load.resolve(specifier + '/package.json');
    if (seen.has(file)) return;
    const entry = manifest.packages.find(pkg => pkg.name === name);
    assert.ok(entry, name);
    const meta = JSON.parse(fs.readFileSync(file));
    assert.equal(meta.name, name, file);
    assert.equal(meta.version, entry.version, file);
    assert.equal(digest(file), entry.packageJsonSHA256, file);
    for (const [part,hash] of Object.entries(entry.sourceFiles)) {
      assert.equal(digest(path.resolve(path.dirname(file),part)),hash,part);
    }
    names.add(name);
    seen.add(file);
    for (const dep in entry.dependencies) check(createRequire(file),dep,dep);
  }
  function host(load, keys) {
    for (const key of keys) {
      const replacement = config.overrides[key];
      if (stage) {
        // Overlay only these SDK imports before the public URLs exist. Do
        // not alter a published install or remove unrelated nested packages.
        const [folder] = load.resolve.paths(key);
        assert.ok(folder.startsWith(dir + path.sep));
        const slot = path.join(folder, key);
        fs.mkdirSync(path.dirname(slot), {recursive:true});
        fs.rmSync(slot, {recursive:true,force:true});
        fs.symlinkSync(path.join(dir,'node_modules',replacement),slot,'dir');
      }
      check(load,key,replacement);
    }
  }
  const storage = owner(root,'@google-cloud/storage');
  host(storage,['gaxios','@google-cloud/paginator','async-retry','retry-request','teeny-request']);
  host(owner(root,'gtoken'),['gaxios']);
  for (const auth of [owner(root,'google-auth-library'),owner(storage,'google-auth-library')]) {
    host(auth,['gaxios','gcp-metadata']);
  }
  for (const parent of [root,owner(root,'@google-cloud/firestore-api')]) {
    const gax = owner(parent,'google-gax');
    host(gax,['retry-request']);
    host(owner(gax,'google-auth-library'),['gaxios','gcp-metadata']);
    const native = gax('node-fetch/package.json');
    assert.equal(native.name,'node-fetch');
    assert.match(native.version,/^3\./);
  }
  assert.deepEqual([...names].sort(),config.names.toSorted());
}

module.exports = ({dir,manager,manifest,consumer,local,published,run}) => {
  const npm = manager === 'npm';
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify({
    private:true, dependencies:config.host, overrides:published ? consumer.overrides : {},
  }));
  const modules = path.join(dir,'node_modules');
  const flags = ['--ignore-scripts','--omit=optional',...(npm ? ['--no-audit','--no-fund'] : [])];
  const lock = path.join(dir,npm ? 'package-lock.json' : 'bun.lock');
  const verify = () => {
    if (!published) {
      for (const [name,url] of Object.entries(local)) {
        const folder = path.join(modules,name);
        fs.mkdirSync(folder,{recursive:true});
        run('tar',['-xzf',url.slice(5),'--strip-components=1','-C',folder],dir);
      }
    }
    graph(dir,manifest,!published);
    for (const runtime of ['node','bun']) run(runtime,[path.join(__dirname,'installed-caller.cjs'),dir],dir);
  };
  run(manager,['install',...flags],dir);
  const initial = fs.readFileSync(lock);
  if (published) for (const item of manifest.packages) assert.ok(initial.includes(item.url),item.name);
  verify();
  fs.rmSync(modules,{recursive:true,force:true});
  run(manager,npm ? ['ci',...flags] : ['install','--frozen-lockfile',...flags],dir);
  assert.deepEqual(fs.readFileSync(lock),initial);
  verify();
  console.log(manager, published ? 'published overrides' : 'local archive overlay',
    'verified on fresh and frozen installs with both Google Auth and GAX branches');
};
module.exports.graph = graph;
module.exports.owner = owner;
