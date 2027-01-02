'use strict';
// Exercise Google's dependency key and web process from the installed tarball.
// A successful import alone does not establish that the buildpack will run it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const config = require('./release.cjs');
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

module.exports = ({dir,manager,manifest,consumer,local,published,run}) => {
  const installName = item => config.installAs[item.name] ?? item.name;
  const dependencies = published ? consumer.dependencies : Object.fromEntries(
    manifest.packages.map(item => [installName(item), local[item.name]])
  );
  const metadata = {private:true, main:'entry.cjs', dependencies};
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(metadata));
  fs.writeFileSync(path.join(dir, 'entry.cjs'), `
    exports.echo = (req, res) => res.json({raw:req.rawBody.toString('utf8'), parsed:req.body});
    exports.accept = event => ({id:event.id, data:event.data});
  `);
  const npm = manager === 'npm';
  const modules = path.join(dir,'node_modules');
  const lock = path.join(dir,npm?'package-lock.json':'bun.lock');
  const flags = ['--ignore-scripts',...(npm?['--no-audit','--no-fund']:[])];
  function verify() {
    for (const item of manifest.packages) {
      const folder = path.join(modules, installName(item));
      const pkg = path.join(folder, 'package.json');
      assert.equal(sha(pkg), item.packageJsonSHA256);
      const metadata = JSON.parse(fs.readFileSync(pkg));
      assert.equal(metadata.name, item.name);
      assert.deepEqual(metadata.dependencies ?? {}, item.name === 'vfunctions-framework' ? config.externalPins : {});
      for (const [file, hash] of Object.entries(item.sourceFiles)) assert.equal(sha(path.join(folder, file)), hash, file);
    }
    require('../stripe-conformance/installed.cjs')(dir, manager, run, false);
    run('node',[require.resolve('./launch.cjs'),dir],dir);
  }
  run(manager,['install',...flags],dir);
  const bytes = fs.readFileSync(lock);
  if (published) for (const item of manifest.packages) assert.ok(bytes.includes(item.url), item.name);
  for (const url of Object.values(config.externalPins)) assert.ok(bytes.includes(url),url);
  verify();
  fs.rmSync(modules,{recursive:true,force:true});
  run(manager,npm?['ci',...flags]:['install','--frozen-lockfile',...flags],dir);
  assert.deepEqual(fs.readFileSync(lock),bytes);
  verify();
  console.log(manager, 'fresh and frozen Framework executable, HTTP raw body and CloudEvent checks passed');
};
