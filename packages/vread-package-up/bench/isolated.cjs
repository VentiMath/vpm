'use strict';
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname,'..');
const directory = fs.mkdtempSync(path.join(os.tmpdir(),'vpm-loader-'));
const manifest = {name:'functions',type:'module',main:'lib/index.js',engines:{node:'24'}};
const file = path.join(directory,'package.json');
fs.writeFileSync(file,JSON.stringify(manifest));
function lookup(name, relative, async) {
  const options = {cwd:path.join(directory,relative), normalize:false};
  fs.mkdirSync(options.cwd,{recursive:true});
  return {name, async, async make(location) {
    const lib = await import(location);
    const read = async ? lib.readPackageUp : lib.readPackageUpSync;
    return () => read(options);
  }, validate(value) {assert.deepEqual(value,{path:file,packageJson:manifest});}};
}
run({root, upstream:path.resolve(root,'../../scripts/consumers/node_modules/read-package-up/index.js'),
  vpm:path.join(root,'index.js'),
  cases:[lookup('Functions loader in lib','lib',true),lookup('Nested handler','lib/handlers/storage',true),
    lookup('Local manifest','.',true),lookup('Synchronous nested lookup','lib/handlers/storage',false)],
  files:['index.js','bench/isolated.cjs','test/fixtures/read-package-up-11.0.0.mjs',
    '../../scripts/consumers/package-lock.json'],
  cleanup:()=>fs.rmSync(directory,{recursive:true,force:true}),
}).catch(error => {console.error(error);process.exitCode=1;});
