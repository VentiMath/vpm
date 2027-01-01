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

const jsonEntry = from.resolve('json-bigint');
const jsonStock = from('json-bigint');
const json = upstream ? jsonStock : require('../../packages/vjson-bigint');
let parses = 0;
require.cache[jsonEntry].exports = {parse(text) { parses++; return json.parse(text); }};

// Keep the caller and metadata headers intact. Only the test process opts in
// to debug output, and the backend captures synthetic values in memory.
const records = [];
process.env.GOOGLE_SDK_NODE_LOGGING = 'gcp-metadata';
chosen.setBackend({
  setFilters() {},
  log(namespace, fields, ...args) { records.push({namespace, severity:fields.severity, text:format(...args)}); },
});
const server = http.createServer((request, response) => {
  response.setHeader('Metadata-Flavor','Google');
  response.end(request.url.endsWith('/zone') ? 'projects/demo/zones/fixture-a'
    : '{"name":"fixture","numericProjectId":3279739563200103600}');
});
(async () => {
  server.listen(0, '127.0.0.1');
  await once(server,'listening');
  try {
    delete process.env.GCE_METADATA_IP;
    process.env.GCE_METADATA_HOST = 'http://127.0.0.1:'+server.address().port;
    const metadata = from('gcp-metadata');
    const project = await metadata.project();
    assert.equal(project.name,'fixture');
    assert.equal(project.numericProjectId.valueOf(),'3279739563200103600');
    assert.equal(records.length,2);
    assert(records.every(r => r.namespace === 'gcp-metadata' && r.severity === 'DEBUG'));
    assert.match(records[0].text,/instance request .*project/);
    assert.match(records[1].text,/instance metadata .*fixture/);
    assert.equal(await metadata.instance('zone'), 'projects/demo/zones/fixture-a');
    assert.equal(parses, 2);
    assert.equal(records.length, 4);
    console.log('Metadata 9.2.3 records, exact project number and plain text fallback passed');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    chosen.setBackend(undefined);
    require.cache[logEntry].exports = stock;
    require.cache[jsonEntry].exports = jsonStock;
  }
})().catch(error => {console.error(error); process.exitCode=1;});
