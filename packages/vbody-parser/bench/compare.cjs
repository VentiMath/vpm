'use strict';
// A complete HTTP request/response comparison against the locked stock tree.
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { createRequire } = require('node:module');
const { gzipSync } = require('node:zlib');
const root = path.resolve(__dirname, '..');
const from = createRequire(path.resolve(root, '../../scripts/consumers/package.json'));
assert.equal(from('body-parser/package.json').version, '2.4.0');
const json = size => JSON.stringify({ title: 'café', data: 'x'.repeat(size) });
const small = json(1024), large = json(65536);
const cases = [
  ['JSON / 1 KiB', 'json', {}, small, 'application/json'],
  ['JSON / 64 KiB', 'json', {}, large, 'application/json'],
  ['JSON / verify', 'json', { verify(req, _res, bytes) { req.rawBody = bytes; } }, small, 'application/json'],
  ['JSON / gzip 64 KiB', 'json', {}, gzipSync(large), 'application/json', 'gzip'],
  ['form / flat', 'urlencoded', {}, 'name=Ada&city=London&tags=math&tags=code', 'application/x-www-form-urlencoded'],
  ['form / nested', 'urlencoded', { extended: true }, 'user[name]=Ada&user[address][city]=London&tags[]=math&tags[]=code', 'application/x-www-form-urlencoded'],
  ['text / UTF-8 13 KiB', 'text', {}, 'café 日本 '.repeat(1024), 'text/plain'],
  ['raw / 64 KiB', 'raw', {}, Buffer.alloc(65536, 120), 'application/octet-stream'],
  ['JSON / malformed', 'json', {}, '{"broken":}', 'application/json'],
];
async function endpoint(middleware) {
  const server = http.createServer((req, res) => middleware(req, res, error => {
    res.statusCode = error?.status || 200;
    // Consume the whole result but send a fixed-size summary, avoiding a large echo.
    res.end(JSON.stringify(error ? { type: error.type } : {
      length: Buffer.isBuffer(req.body) ? req.body.length : JSON.stringify(req.body).length,
      first: Buffer.isBuffer(req.body) ? req.body[0] : null,
      saved: req.rawBody?.length,
    }));
  }));
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { server, agent: new http.Agent({ keepAlive: true, maxSockets: 1 }) };
}
function request(endpoint, body, type, encoding) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: endpoint.server.address().port, method: 'POST', agent: endpoint.agent,
      headers: { 'content-type': type, 'content-length': Buffer.byteLength(body), ...(encoding ? { 'content-encoding': encoding } : {}) } }, res => {
      let result = '';
      res.setEncoding('utf8'); res.on('data', chunk => { result += chunk; });
      res.on('error', reject); res.on('end', () => resolve([res.statusCode, result]));
    });
    req.setTimeout(5000, () => req.destroy(new Error('benchmark request timed out')));
    req.on('error', reject); req.end(body);
  });
}

const listeners = [];
const primitives = ['vbytes', 'vcontent-type', 'vdebug', 'vhttp-errors', 'viconv-lite', 'von-finished',
  'vqs', 'vraw-body', 'vtype-is', 'vms', 'vstatuses', 'vee-first', 'vmedia-typer', 'vmime-types', 'vmime-db'];
const sources = primitives.flatMap(name => {
  const base = path.resolve(root, '..', name);
  return require('node:fs').readdirSync(base)
    .filter(file => /\.(?:c?js|json)$/.test(file) || file === 'lib' || file === 'encodings')
    .map(file => '../' + name + '/' + file);
});

function expected(kind, input, encoding, options) {
  if (input === '{"broken":}') return [400, JSON.stringify({ type: 'entity.parse.failed' })];
  let value;
  if (kind === 'json') value = JSON.parse(encoding ? large : input);
  else if (kind === 'urlencoded') {
    value = options.extended ? { user: { name: 'Ada', address: { city: 'London' } }, tags: ['math', 'code'] } :
      { name: 'Ada', city: 'London', tags: ['math', 'code'] };
  } else value = input;
  return [200, JSON.stringify({
    length: kind === 'raw' ? value.length : JSON.stringify(value).length,
    first: kind === 'raw' ? 120 : null,
    saved: options.verify ? Buffer.byteLength(input) : undefined,
  })];
}

require('../../../scripts/bench-process.cjs').run({
  root, upstream: from.resolve('body-parser'), vpm: root,
  files: ['package.json', 'index.js', 'lib', 'bench/compare.cjs', '../../scripts/consumers/package-lock.json', ...sources],
  cases: cases.map(([name, kind, options, input, type, encoding]) => {
    const target = expected(kind, input, encoding, options);
    return {
      name, async: true,
      async make(file) {
        const listener = await endpoint(require(file)[kind](options));
        listeners.push(listener);
        return () => request(listener, input, type, encoding);
      },
      validate(value) { assert.deepEqual(value, target); },
    };
  }),
  async cleanup() {
    await Promise.all(listeners.map(({ server, agent }) => new Promise(resolve => {
      agent.destroy();
      server.closeAllConnections();
      server.close(resolve);
    })));
  },
}).catch(error => { console.error(error); process.exitCode = 1; });
