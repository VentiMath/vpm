'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const launch=require('./launch-chrome.cjs');
test('waits for a complete port file and reports early process failure with stderr',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'vlx-launch-test-')),file=path.join(dir,'DevToolsActivePort');let child;
 try{
  child=spawn(process.execPath,['-e',`const fs=require('fs');fs.writeFileSync(process.argv[1],'12345');setTimeout(()=>fs.appendFileSync(process.argv[1],'\\n/devtools/browser/test'),80);setTimeout(()=>{},5000)`,file]);
  assert.equal(await launch.waitForPort(child,file,{timeout:2000}),12345);child.kill();
  child=spawn(process.execPath,['-e',"process.stderr.write('startup diagnostic');process.exit(17)"]);
  await assert.rejects(launch.waitForPort(child,path.join(dir,'missing'),{timeout:2000}),/Chrome exited \(17\).*\nChrome stderr: startup diagnostic/);
  child=spawn(process.execPath,['-e','setTimeout(()=>{},5000)']);
  await assert.rejects(launch.waitForPort(child,path.join(dir,'missing'),{timeout:60}),/within 60ms/);
 }finally{child?.kill();await fs.rm(dir,{recursive:true,force:true});}
});
test('a missing executable fails promptly instead of waiting for readiness',async()=>{
 await assert.rejects(launch('/nonexistent-vlx-chrome','/tmp/unused-vlx-profile'),/ENOENT/);
});
test('an inherited diagnostics pipe cannot keep a finished browser check alive', { skip: process.platform === 'win32' }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'vlx-launch-pipe-'));
  const executable = path.join(dir, 'fake-browser');
  try {
    // A helper outlives the browser while still holding its stderr. Removing
    // the profile releases it even if the runner hangs and needs termination.
    await fs.writeFile(executable, [
      '#!/bin/sh',
      'cd "$(dirname "$0")" || exit 1',
      '(while [ -e hold ]; do sleep 0.05; done) &',
      'printf "12345\\n/devtools/browser/ready\\n" > DevToolsActivePort',
      'while [ ! -e done ]; do sleep 0.02; done',
    ].join('\n'), { mode: 0o700 });
    await fs.writeFile(path.join(dir, 'hold'), '');
    const probe = `
      const launch = require(process.argv[1]);
      launch(process.argv[2], process.argv[3]).then(({child, port}) => {
        child.once("exit", code => {
          require("node:assert/strict").equal(code, 0);
          console.log(port);
        });
        require("node:fs").writeFileSync(process.argv[3] + "/done", "");
      });
    `;
    const result = require('node:child_process').spawnSync(process.execPath,
      ['-e', probe, require.resolve('./launch-chrome.cjs'), executable, dir],
      { encoding: 'utf8', timeout: 5000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), '12345');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
