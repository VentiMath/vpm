'use strict';
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {format} = require('node:util');
const {once} = require('node:events');
const http = require('node:http');
const from = createRequire(require.resolve('gcp-metadata'));
assert.equal(from('gcp-metadata/package.json').version,'9.2.3');
const upstream = process.argv.includes('--upstream');
const logEntry = from.resolve('google-logging-utils');
const stock = from('google-logging-utils');
const chosen = upstream ? stock : require('../../packages/vgoogle-logging-utils');
require.cache[logEntry].exports = chosen;

// Keep the caller, headers and parser intact. Only the test process opts in
// to debug output, and the backend captures synthetic values in memory.
const records = [];
process.env.GOOGLE_SDK_NODE_LOGGING = 'gcp-metadata';
chosen.setBackend({
  setFilters() {},
  log(namespace, fields, ...args) { records.push({namespace, severity:fields.severity, text:format(...args)}); },
});
const server = http.createServer((request, response) => {
  response.setHeader('Metadata-Flavor','Google');
  response.end('{"name":"fixture"}');
});
(async () => {
  server.listen(0, '127.0.0.1');
  await once(server,'listening');
  try {
    delete process.env.GCE_METADATA_IP;
    process.env.GCE_METADATA_HOST = 'http://127.0.0.1:'+server.address().port;
    const metadata = from('gcp-metadata');
    assert.equal((await metadata.project()).name,'fixture');
    assert.equal(records.length,2);
    assert(records.every(r => r.namespace === 'gcp-metadata' && r.severity === 'DEBUG'));
    assert.match(records[0].text,/instance request .*project/);
    assert.match(records[1].text,/instance metadata .*fixture/);
    console.log('Metadata 9.2.3 request and response debug records passed');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    chosen.setBackend(undefined);
    require.cache[logEntry].exports = stock;
  }
})().catch(error => {console.error(error); process.exitCode=1;});
