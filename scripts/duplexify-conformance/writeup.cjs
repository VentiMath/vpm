'use strict';
const http = require('node:http');
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {once} = require('node:events');

// Run in its own process so the real CJS Storage layer binds the selected
// stream adapter at first import. Count uses to guard against testing a bypass.
const storage = createRequire(require.resolve('../firebase-admin-conformance/node_modules/@google-cloud/storage/package.json'));
const stock = storage('duplexify');
const adapter = process.argv.includes('--upstream') ? stock : require('../../packages/vduplexify');
let uses = 0;
require.cache[storage.resolve('duplexify')].exports = new Proxy(adapter, {
  apply(target, receiver, args) { uses++; return Reflect.apply(target, receiver, args); },
});
const {Storage, CRC32C} = storage('@google-cloud/storage');
const data = Buffer.alloc(128 * 1024 + 17, 0xa5).subarray(7,-3);
data.set([0, 10, 13, 255, 0]);
const checksum = new CRC32C();
checksum.update(data);
const requests = [];
const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://fixture');
  const chunks = [];
  for await (const bytes of request) chunks.push(bytes);
  requests.push({url, body:Buffer.concat(chunks)});
  response.setHeader('content-type','application/json');
  const name = url.searchParams.get('name');
  if (name === 'denied.png') {
    response.statusCode = 403;
    response.end(JSON.stringify({error:{code:403, message:'denied'}}));
    return;
  }
  response.end(JSON.stringify({name, bucket:'demo', size:String(data.length), crc32c:checksum.toString()}));
});
(async () => {
  server.listen(0, '127.0.0.1');
  await once(server,'listening');
  try {
    const client = new Storage({projectId:'fixture', apiEndpoint:'http://127.0.0.1:'+server.address().port,
      useAuthWithCustomEndpoint:false, retryOptions:{autoRetry:false}});
    const bucket = client.bucket('demo');
    const save = name => bucket.file(name).save(data, {contentType:'image/png', resumable:false});
    await save('proofs/page.png');
    await assert.rejects(save('denied.png'), {code:403});
    assert.equal(requests.length,2);
    assert.equal(requests[0].url.searchParams.get('name'),'proofs/page.png');
    assert(uses >= 2);
    for (const {url, body} of requests) {
      assert.equal(url.searchParams.get('uploadType'),'multipart');
      const offset = body.indexOf(data);
      assert(offset > 0);
      assert.match(body.subarray(0, offset).toString(), /image\/png/);
      assert.equal(body.indexOf(data,offset+1),-1);
      assert.equal(body[offset+data.length], 13);
    }
    console.log('Storage 8.4.0 File.save passed multipart bytes, CRC32C and denial with '+uses+' duplex adapters');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
