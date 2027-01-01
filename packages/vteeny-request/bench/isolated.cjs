'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const name = require('../PROVENANCE.json').upstream.package;
const upstream = path.resolve(root,'../../scripts/firebase-admin-conformance/node_modules',name);
const files = ['index.js','package.json','PROVENANCE.json','bench/isolated.cjs',
  '../../scripts/firebase-admin-conformance/package-lock.json'];
assert.equal(require(path.join(upstream,'package.json')).version, require('../package.json').version);

const http = require('node:http');
const {once} = require('node:events');
files.push('lib','../vnode-fetch/index.js','../vstream-events/index.js');
let server, cleanup;
const bytes = Buffer.from(Array.from({length:4096},(_,i) => i % 256));
for (const key of ['HTTP_PROXY','HTTPS_PROXY','http_proxy','https_proxy']) delete process.env[key];
async function listen() {
  server = http.createServer((request,response) => {
    if (request.url === '/object') return response.end(bytes);
    response.setHeader('content-type','application/json');
    response.end('{"items":[{"name":"demo"}]}');
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
}
const cases = [false,true].map(binary => ({
  name:binary ? 'Media download over HTTP' : 'Storage JSON over HTTP', async:true,
  async make(location) {
    if (!server) await listen();
    const {teenyRequest} = require(location);
    const uri = 'http://127.0.0.1:'+server.address().port+(binary ? '/object' : '/listing');
    const options = {uri,forever:true,proxy:false,...(binary ? {encoding:null} : {json:true})};
    cleanup = () => teenyRequest.close?.();
    if (binary) return async () => {
      const chunks = [];
      for await (const chunk of teenyRequest(options)) chunks.push(chunk);
      return Buffer.concat(chunks);
    };
    return () => new Promise((resolve,reject) => teenyRequest(options,
      (error,_response,data) => error ? reject(error) : resolve(data)));
  },
  validate(data) {
    if (binary) assert.deepEqual(data,bytes);
    else assert.equal(data.items[0].name,'demo');
  },
}));
async function close() {
  cleanup?.();
  server?.closeAllConnections();
  server?.close();
}
run({root, upstream, vpm: root, cases, files, cleanup:close}).catch(error => {console.error(error); process.exitCode = 1;});
