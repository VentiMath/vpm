'use strict';
// Use the Admin client's installed key fetcher and an ephemeral local endpoint.
// Never substitute the JWKS implementation via the module cache.
const assert = require('node:assert/strict');
const http = require('node:http');
const {once} = require('node:events');
const path = require('node:path');
const {createRequire} = require('node:module');
const {createPublicKey} = require('node:crypto');

async function run(dir) {
  const entry = dir
    ? createRequire(path.resolve(dir, 'package.json')).resolve('vfirebase-admin/app')
    : require.resolve('../../packages/vfirebase-admin/lib/app/index.js');
  const fromAdmin = createRequire(entry);
  const key = createPublicKey(require('../firebase-admin-conformance/upstream/test/resources/mock.key.json').private_key);
  const jwk = {...key.export({format:'jwk'}),kid:'one',alg:'RS256',use:'sig'};
  const {JwksFetcher} = fromAdmin('../utils/jwt.js');
  assert.equal(fromAdmin('vjwks-rsa/package.json').version,'4.1.0');
  let calls = 0, document = {keys:[jwk]};
  const server = http.createServer((req,res)=>{
    calls++;
    assert.equal(req.url,'/keys');
    res.writeHead(200,{'content-type':'application/json'});
    res.end(JSON.stringify(document));
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    const keys = new JwksFetcher('http://127.0.0.1:'+server.address().port+'/keys');
    const first = await Promise.all(Array.from({length:8},()=>keys.fetchPublicKeys()));
    assert.equal(calls,1);
    for(const result of first) assert.deepEqual(createPublicKey(result.one).export({format:'jwk'}),key.export({format:'jwk'}));
    document = {keys:[jwk,{...jwk}]};
    await assert.rejects(keys.refresh());
    assert.equal(calls,2);
    document = {keys:[{...jwk,kid:'two'}]};
    assert.deepEqual(Object.keys(await keys.refresh()),['two']);
    assert.deepEqual(Object.keys(await keys.fetchPublicKeys()),['two']);
    assert.equal(calls,3);
    console.log('Admin JWKS client shared eight reads, rejected duplicate IDs and rotated cleanly.');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
}
run(process.argv[2]).catch(err=>{console.error(err);process.exitCode=1;});
