'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Find the importer's package even when its exports hide package.json.
function owner(load, name) {
  for (const root of load.resolve.paths(name)) {
    const file = path.join(root, name, 'package.json');
    if (fs.existsSync(file)) return createRequire(fs.realpathSync(file));
  }
  throw new Error('Missing host ' + name);
}

function graph(config, hosts, dir, manifest, stage = false) {
  dir = fs.realpathSync(dir);
  const root = createRequire(path.join(dir,'package.json'));
  const seen = new Set(), names = new Set();
  function check(load, specifier, name) {
    // Admin deliberately exports only its service entry points.
    const file = specifier === 'vfirebase-admin'
      ? path.resolve(path.dirname(load.resolve(specifier + '/app')), '../../package.json')
      : load.resolve(specifier + '/package.json');
    if (Object.hasOwn(config.externalPins ?? {}, name)) {
      if (seen.has(file)) return;
      const meta = JSON.parse(fs.readFileSync(file));
      assert.equal(meta.name,name);
      assert.ok(config.externalPins[name].endsWith('/'+name+'-'+meta.version+'.tgz'));
      const base = path.dirname(file);
      const hashes = fs.readdirSync(base,{recursive:true,withFileTypes:true})
        .filter(entry => entry.isFile())
        .map(entry => path.relative(base,path.join(entry.parentPath,entry.name)).split(path.sep).join('/'))
        .filter(part => part !== '.bun-tag' && !part.startsWith('node_modules/'))
        .map(part => [part,digest(path.join(base,part))]).sort();
      assert.equal(createHash('sha256').update(JSON.stringify(hashes)).digest('hex'),
        config.installedHashes[name],name+' external package contents');
      seen.add(file);
      for (const [dep,url] of Object.entries(meta.dependencies ?? {})) {
        const pin = config.externalEdges?.[name]?.[dep] ?? config.externalPins[dep];
        assert.equal(url,pin, name + ' -> ' + dep);
        check(createRequire(file),dep,dep);
      }
      return;
    }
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
    for (const dep of Object.keys({...entry.dependencies, ...entry.optionalDependencies})) {
      check(createRequire(file),dep,dep);
    }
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
  for (const name of config.direct ?? []) check(root,name,name);
  hosts(root, host, owner);
  assert.deepEqual([...names].sort(),config.names.toSorted());
}

function installed(config, hosts, caller, {dir,manager,manifest,consumer,local,published,run}) {
  const npm = manager === 'npm';
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify({
    private:true, dependencies:published ? {...config.host,...consumer.dependencies} : {...config.host,...config.externalPins}, overrides:published ? consumer.overrides : (config.existingOverrides ?? {}),
  }));
  const modules = path.join(dir,'node_modules');
  const flags = ['--ignore-scripts',...(config.includeOptional ? [] : ['--omit=optional']),...(npm ? ['--no-audit','--no-fund'] : [])];
  const lock = path.join(dir,npm ? 'package-lock.json' : 'bun.lock');
  const verify = () => {
    if (!published) {
      for (const [name,url] of Object.entries(local)) {
        const folder = path.join(modules,name);
        fs.mkdirSync(folder,{recursive:true});
        run('tar',['-xzf',url.slice(5),'--strip-components=1','-C',folder],dir);
      }
    }
    graph(config,hosts,dir,manifest,!published);
    for (const runtime of ['node','bun']) run(runtime,[caller,dir],dir);
  };
  run(manager,['install',...flags],dir);
  const initial = fs.readFileSync(lock);
  for (const url of Object.values(config.existingOverrides ?? {})) assert.ok(initial.includes(url),url);
  if (published) for (const item of manifest.packages) assert.ok(initial.includes(item.url),item.name);
  verify();
  fs.rmSync(modules,{recursive:true,force:true});
  run(manager,npm ? ['ci',...flags] : ['install','--frozen-lockfile',...flags],dir);
  assert.deepEqual(fs.readFileSync(lock),initial);
  verify();
  console.log(manager, published ? 'published overrides' : 'local archive overlay',
    'verified on fresh and frozen installs for',config.fixture);
}

module.exports = function verifier(config, hosts, caller) {
  const check = options => installed(config, hosts, caller, options);
  check.owner = owner;
  check.graph = (dir, manifest, stage) => graph(config, hosts, dir, manifest, stage);
  return check;
};
