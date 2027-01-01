'use strict';

const {run} = require('../../../scripts/bench-process.cjs');
const {createRequire} = require('node:module');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const upstream = path.resolve(root,'../../scripts/google-http-conformance/node_modules/gcp-metadata');

let server;
async function connect(location) {
  const library = require(location);
  library.setGCPResidency(true);
  server = require('node:http').createServer((request,response) => {
    if (request.headers['metadata-flavor'] !== 'Google') response.statusCode = 400;
    response.setHeader('Metadata-Flavor','Google');
    response.end('fixture-id');
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  process.env.GCE_METADATA_HOST = 'http://127.0.0.1:' + server.address().port;
  return () => library.project('project-id');
}

function sample(name, read, data, validate) {
  return {name, async:true, make(location) {
    if (server) {server.closeAllConnections();server.close();server = null;}
    const load = createRequire(path.join(location,'package.json'));
    const client = load(location === root ? 'vgaxios' : 'gaxios');
    const reply = {status:200, headers:new Headers({'metadata-flavor':'Google'}), data};
    client.request = async () => reply;
    const library = require(location);
    library.setGCPResidency(true);
    return () => read(library);
  }, validate};
}

process.env.GCE_METADATA_HOST = 'http://metadata.example.invalid';
for (const name of ['GCE_METADATA_IP','METADATA_SERVER_DETECTION','DETECT_GCP_RETRIES']) delete process.env[name];
process.env.NO_PROXY = '*';
run({root, upstream, vpm:root, cleanup(){server?.close();}, cases:[
  {name:'Project ID over loopback HTTP', async:true, make:connect, validate:value => assert.equal(value,'fixture-id')},
  sample('Cached availability', m => m.isAvailable(), '{}', value => assert.equal(value,true)),
  sample('Project ID', m => m.project('project-id'), 'fixture-id', value => assert.equal(value,'fixture-id')),
  sample('Service account token', m => m.instance({property:'service-accounts/default/token',params:{scopes:'a,b'}}),
    '{"access_token":"test","expires_in":3600}', value => assert.equal(value.expires_in,3600)),
  sample('Exact project number', m => m.project(), '{"numericProjectId":3279739563200103600}',
    value => assert.equal(value.numericProjectId.valueOf(),'3279739563200103600')),
], files:['index.js','residency.js','route.js','package.json','PROVENANCE.json','bench/isolated.cjs',
  '../../scripts/google-http-conformance/package-lock.json','../vjson-bigint/index.js','../vgaxios/index.js','../vgaxios/lib']})
.catch(error => {console.error(error); process.exitCode = 1;});
