'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname,'..');
const url = 'https://storage.example.invalid/v1/b/demo/o';
function exchange(name, options, body, type, check) {
  return {name, async:true, make(location) {
    const {Gaxios} = require(location);
    const client = new Gaxios({noProxy:['*'], fetchImplementation:async () =>
      new Response(body, {headers:{'content-type':type}})});
    return () => client.request({url,...options});
  }, validate:check};
}
const json = 'application/json';
run({root, upstream:path.resolve(root,'../../scripts/google-http-conformance/node_modules/gaxios8'), vpm:root,
  cases:[
    exchange('Authenticated JSON', {headers:{authorization:'Bearer test'}, params:{prefix:'uploads/'}, responseType:'json'},
      '{"items":[{"name":"uploads/one"}]}', json, ({data,config}) => {
        assert.equal(config.url.searchParams.get('prefix'),'uploads/');
        assert.equal(config.headers.get('authorization'),'Bearer test');
        assert.equal(data.items[0].name,'uploads/one');
      }),
    exchange('OAuth refresh', {method:'POST', data:new URLSearchParams({grant_type:'refresh_token',refresh_token:'example'})},
      '{"access_token":"token","expires_in":3600}', json, ({data,config}) => {
        assert.equal(data.access_token,'token');
        assert.equal(String(config.body),'grant_type=refresh_token&refresh_token=example');
      }),
    exchange('Binary download', {responseType:'arraybuffer'}, new Uint8Array(8192).fill(21),
      'application/octet-stream', ({data}) => {assert.equal(data.byteLength,8192); assert.equal(new Uint8Array(data)[8191],21);}),
  ],
  files:['index.js','lib','package.json','PROVENANCE.json','bench/isolated.cjs','../vextend/index.js',
    '../../scripts/google-http-conformance/package-lock.json'],
}).catch(error => {console.error(error); process.exitCode = 1;});
