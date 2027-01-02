'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const dir = path.resolve(process.argv[2]);
const app = process.argv[3] === '--app';
const key = '@google-cloud/functions-framework';
const folder = path.join(dir,'node_modules',key);
const bin = path.join(dir,'node_modules/.bin/functions-framework');
const pkg = require(path.join(folder,'package.json'));
assert.ok(require(path.join(dir,'package.json')).dependencies[key]);
assert.equal(pkg.name,'vfunctions-framework');
for (const name of ['functions-framework','vfunctions-framework']) {
  const file = path.join(dir,'node_modules/.bin',name);
  fs.accessSync(file,fs.constants.X_OK);
  assert.equal(fs.realpathSync(file),fs.realpathSync(path.join(folder,'lib/main.js')));
}

async function launch(runtime, target, signature) {
  const child = spawn(runtime || bin, runtime ? [bin] : [], {cwd:dir,env:{
    PATH:process.env.PATH, PORT:'0', K_SERVICE:target, FUNCTION_TARGET:target,
    GCLOUD_PROJECT:'demo-runtime-check', FIREBASE_CONFIG:'{"projectId":"demo-runtime-check"}',
    FUNCTION_SIGNATURE_TYPE:signature, LOG_EXECUTION_ID:'true',
  },stdio:['ignore','pipe','pipe']});
  let output = '';
  const closed = once(child,'close');
  const timer = setTimeout(()=>child.kill('SIGKILL'),15000);
  try {
    const port = await new Promise((resolve,reject)=>{
      child.on('error',reject);
      child.on('close',code=>reject(new Error(target+' stopped before listening ('+code+'): '+output)));
      for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{
        output += chunk;
        const match = output.match(/localhost:(\d+)\//);
        if (match) resolve(match[1]);
      });
    });
    const url = 'http://127.0.0.1:'+port+'/';
    if (app) {
      // Method validation precedes credential, Firestore and Stripe access.
      const reply = await fetch(url);
      assert.equal(reply.status,405);
      assert.deepEqual(await reply.json(),{error:'Method not allowed'});
      return;
    }
    const data = {key:'A + B / π'};
    const event = {specversion:'1.0',source:'/test',id:'delivery',type:'example',data};
    const isEvent = signature === 'cloudevent';
    const body = JSON.stringify(isEvent ? event : data,null,2)+'\n';
    const response = await fetch(url,{method:'POST',body,headers:{
      'content-type':isEvent?'application/cloudevents+json':'application/json; charset=utf-8',
    }});
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),isEvent?{id:event.id,data}:{raw:body,parsed:data});
  } finally {
    if (child.exitCode === null) child.kill('SIGTERM');
    await closed;
    clearTimeout(timer);
  }
}
(async()=>{
  for (const runtime of [null,'bun']) {
    if (app) await launch(runtime,'stripeWebhook','http');
    else {
      await launch(runtime,'echo','http');
      await launch(runtime,'accept','cloudevent');
    }
  }
  console.log('Framework launch passed on Node and Bun');
})().catch(error=>{console.error(error);process.exitCode=1;});
