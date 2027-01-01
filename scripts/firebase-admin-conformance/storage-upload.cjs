'use strict';
// Resolve gaxios from Storage itself. The default Google Auth client uses a
// different major and would leave Storage's resumable path untested.
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {createRequire} = require('node:module');
const http = require('node:http');
const path = require('node:path');
const from = createRequire(path.join(__dirname, 'node_modules/@google-cloud/storage/package.json'));
const id = from.resolve('gaxios');
const stock = from('gaxios');
const client = process.argv.includes('--upstream') ? stock : require('../../packages/vgaxios');
const calls = [];
require.cache[id].exports = {...client, request(options) {
  calls.push(options.method);
  return client.request(options);
}};
process.env.NO_PROXY = '*';
const {Storage} = require('@google-cloud/storage');
const content = Buffer.from([0, 1, 42, 255, 13, 10]);
const traffic = [];
let apiEndpoint;
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  traffic.push([req.method, new URL(req.url, apiEndpoint), Buffer.concat(chunks)]);
  res.setHeader('content-type', 'application/json');
  if (req.method === 'POST') res.setHeader('location', apiEndpoint + '/session');
  res.end(JSON.stringify({bucket:'demo', name:'uploads/one', size:String(content.length)}));
});
(async () => {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    apiEndpoint = 'http://127.0.0.1:' + server.address().port;
    const storage = new Storage({projectId:'test', apiEndpoint, retryOptions:{autoRetry:false}});
    await storage.bucket('demo').file('uploads/one').save(content, {resumable:true, validation:false});
    assert.deepEqual(calls.map(method => method.toUpperCase()), ['POST','PUT']);
    assert.equal(traffic[0][1].searchParams.get('uploadType'),'resumable');
    assert.equal(traffic[0][1].searchParams.get('name'),'uploads/one');
    assert.equal(traffic[1][1].pathname,'/session');
    assert.deepEqual(traffic[1][2],content);
    console.log('Storage file.save sent a resumable session and an exact binary upload');
  } finally {
    require.cache[id].exports = stock;
    server.closeAllConnections();
    server.close();
  }
})().catch(error => {console.error(error); process.exitCode=1;});
