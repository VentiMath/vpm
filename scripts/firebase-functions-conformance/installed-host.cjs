'use strict';
// Exercise the real Framework with its own resolved imports. No require cache
// changes, emulator settings, live Firebase projects or network credentials.
const assert = require('node:assert/strict');
const path = require('node:path');
const {once} = require('node:events');
const {createRequire} = require('node:module');
const app = createRequire(path.resolve(process.argv[2], 'package.json'));
const host = createRequire(app.resolve('@google-cloud/functions-framework'));
const sdk = createRequire(app.resolve('vfirebase-functions/v2/https'));
// The buildpack uses the same dependency key for both hosts. The original
// entry lives under build/src and does not export the package manifest.
const vpm = require('node:fs').existsSync(path.join(path.dirname(app.resolve('@google-cloud/functions-framework')), 'lib/server.js'));
if (vpm) assert.equal(host('./package.json').name, 'vfunctions-framework');
const {getServer} = host(vpm ? './lib/server.js' : './server.js');
const {parseOptions} = host(vpm ? './lib/options.js' : './options.js');
const {onRequest, onCall} = app('vfirebase-functions/v2/https');
const express = host(vpm ? 'vexpress' : 'express');

async function exercise() {
  const versions = {express:'vexpress', 'body-parser':'vbody-parser', 'on-finished':'von-finished'};
  for (const [key,name] of Object.entries(versions)) {
    const provider = vpm ? name : key;
    assert.equal(host(provider + '/package.json').name, name);
    assert.equal(host(provider + '/package.json').version, sdk(name + '/package.json').version);
  }
  const router = createRequire(host.resolve(vpm ? 'vexpress' : 'express'));
  if (vpm) assert.equal(express, sdk('vexpress'), 'duplicate Express runtime');
  assert.equal(router('vrouter/package.json').version, '2.3.0');
  assert.equal(sdk('vfirebase-admin/app'), app('vfirebase-admin/app'));
  const admin = createRequire(app.resolve('vfirebase-admin/app'));
  assert.equal(admin('vgoogle-cloud-storage'), app('vgoogle-cloud-storage'));
  const firestore = createRequire(admin.resolve('vgoogle-cloud-firestore'));
  assert.equal(firestore('vgoogle-auth-library'), admin('vgoogle-auth-library'));

  const api = express();
  const inner = express.Router({mergeParams:true});
  inner.post('/:problem', (req,res) => res.status(201).json({
    ...req.params, query:req.query.q, body:req.body, raw:req.rawBody.toString('utf8'),
  }));
  api.use('/sets/:set', inner);
  api.get('/error', async () => { throw new Error('handler error'); });
  api.use((error, req, res, next) => res.status(422).send(error.message));
  const options = () => parseOptions([], {FUNCTION_SIGNATURE_TYPE:'http', GCLOUD_PROJECT:'demo-runtime-check'});
  const servers = [
    getServer(onRequest({cors:true}, api), options()),
    getServer(onCall(req => ({answer:req.data.n+1})), options()),
  ];
  try {
    for (const server of servers) {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
    }
    const [base, callable] = servers.map(s => 'http://127.0.0.1:' + s.address().port);
    const post = body => ({method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
    const request = post({answer:42});
    const saved = await fetch(base+'/sets/algebra/one%20two?q=a+b', request);
    assert.equal(saved.status, 201);
    assert.deepEqual(await saved.json(), {set:'algebra', problem:'one two', query:'a b', body:{answer:42}, raw:request.body});
    const error = await fetch(base+'/error');
    assert.equal(error.status, 422);
    assert.equal(await error.text(), 'handler error');
    const origin = 'https://app.example';
    const optionsResponse = await fetch(callable, {method:'OPTIONS',headers:{origin,'access-control-request-method':'POST'}});
    assert.equal(optionsResponse.status, 204);
    assert.equal(optionsResponse.headers.get('access-control-allow-origin'), origin);
    const reply = await fetch(callable, post({data:{n:41}}));
    assert.equal(reply.status, 200);
    assert.deepEqual(await reply.json(), {result:{answer:42}});
  } finally {
    await Promise.all(servers.filter(s=>s.listening).map(s=>new Promise(resolve=>{
      s.close(resolve);
      s.closeAllConnections();
    })));
  }
}
exercise().catch(error => { console.error(error); process.exitCode=1; });
