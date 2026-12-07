'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os');
const path = require('node:path'), http = require('node:http');
const {request} = require('../../vsend/test/helpers.cjs');
const root = path.resolve(__dirname, '..'), resources = [];
const redirectBody = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Redirecting</title>\n</head>\n<body>\n<pre>Redirecting to /dir/?x=1</pre>\n</body>\n</html>\n';
const scenarios = [
  ['4 KiB GET', '/data.bin', {}, 200, 'a'.repeat(4096)],
  ['HEAD', '/data.bin', {method: 'HEAD'}, 200, ''],
  ['304', '/data.bin', {headers: {'if-none-match': '*'}}, 304, ''],
  ['range', '/data.bin', {headers: {range: 'bytes=0-1023'}}, 206, 'a'.repeat(1024)],
  ['directory redirect', '/dir?x=1', {}, 301, redirectBody],
  ['405', '/data.bin', {method: 'POST'}, 405, ''],
  ['missing file', '/missing', {}, 404, 'error 404'],
];
const cases = scenarios.map(([name, route, options, status, body]) => ({
  name, async: true,
  async make(library) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'vstatic-bench-'));
    fs.writeFileSync(directory + '/data.bin', 'a'.repeat(4096));
    fs.mkdirSync(directory + '/dir');
    fs.utimesSync(directory + '/data.bin', new Date('2025-01-01T00:00:00Z'), new Date('2025-01-01T00:00:00Z'));
    const middleware = require(library)(directory, {fallthrough: false});
    const server = http.createServer((req, res) => middleware(req, res, error => {
      res.statusCode = error?.statusCode || 404;
      res.end('error ' + res.statusCode);
    }));
    const agent = new http.Agent({keepAlive: true, maxSockets: 1});
    resources.push({directory, server, agent});
    await new Promise((resolve, reject) => {server.once('error', reject); server.listen(0, '127.0.0.1', resolve);});
    return () => request(server, route, {...options, agent});
  },
  validate(actual) {
    assert.equal(actual.status, status); assert.equal(actual.body, body);
    if ([200, 206, 304].includes(status)) {
      assert.equal(actual.headers.etag, 'W/"1000-1941f297c00"');
      assert.equal(actual.headers['cache-control'], 'public, max-age=0');
      assert.equal(actual.headers['content-range'], status === 206 ? 'bytes 0-1023/4096' : undefined);
      assert.equal(actual.headers['content-length'], status === 304 ? undefined : status === 206 ? '1024' : '4096');
    }
    if (status === 301) {assert.equal(actual.headers.location, '/dir/?x=1'); assert.equal(+actual.headers['content-length'], body.length);}
    if (status === 405) {assert.equal(actual.headers.allow, 'GET, HEAD'); assert.equal(actual.headers['content-length'], '0');}
  },
}));
require('../../../scripts/bench-process.cjs').run({
  root, upstream: path.resolve(root, '../../scripts/serve-static-conformance/node_modules/serve-static'), vpm: root, cases,
  files: ['index.js', 'responses.cjs', 'package.json', 'bench/process.cjs', '../vsend/index.js', '../vsend/options.cjs', '../vsend/conditions.cjs',
    '../vsend/test/helpers.cjs', '../vparseurl/index.js', '../../scripts/serve-static-conformance/package-lock.json',
    '../../scripts/serve-static-conformance/node_modules/serve-static/index.js'],
  async cleanup() {
    for (const {server, agent, directory} of resources) {
      agent.destroy(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
      fs.rmSync(directory, {recursive: true, force: true});
    }
  },
}).catch(error => {console.error(error); process.exitCode = 1;});
