'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {request} = require('../test/helpers.cjs');
const root = path.resolve(__dirname, '..');
const resources = [];
let previousDirectory;
let upstream = path.resolve(root, '../../scripts/send-conformance/node_modules/send');
if (process.argv.includes('--previous')) {
  const control = require('./previous.json');
  const {execFileSync} = require('node:child_process');
  const {createHash} = require('node:crypto');
  previousDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'vsend-before-'));
  for (const [name, hash] of Object.entries(control.files)) {
    const bytes = execFileSync('git', ['show', control.commit + ':packages/vsend/' + name], {cwd: root});
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
    fs.writeFileSync(path.join(previousDirectory, name), bytes);
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(previousDirectory, 'node_modules'), 'dir');
  upstream = path.join(previousDirectory, 'index.js');
}
const scenarios = [
  {name: '4 KiB GET', options: {}, status: 200, length: 4096},
  {name: 'HEAD', options: {method: 'HEAD'}, status: 200, length: 0},
  {name: '1 KiB range', options: {headers: {range: 'bytes=0-1023'}}, status: 206, length: 1024},
  {name: '304', options: {headers: {'if-none-match': '*'}}, status: 304, length: 0},
];
// Longer fixed batches make each timed sample cover at least 256 complete requests.
const batch = 256;
const cases = scenarios.filter(scene => scene.name === 'HEAD' || scene.name === '304').map(scene => ({
  name: scene.name + ' / 256 requests',
  async: true,
  async make(file) {
    const send = require(file);
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'vsend-process-'));
    const filename = path.join(directory, 'data.bin');
    fs.writeFileSync(filename, Buffer.alloc(4096, 97));
    fs.utimesSync(filename, new Date('2025-01-01T00:00:00Z'), new Date('2025-01-01T00:00:00Z'));
    const server = http.createServer((req, res) => send(req, '/data.bin', {root: directory}).pipe(res));
    const agent = new http.Agent({keepAlive: true, maxSockets: 1});
    resources.push({server, agent, directory});
    await new Promise((resolve, reject) => {server.once('error', reject); server.listen(0, '127.0.0.1', resolve);});
    return async () => { let last; for (let i = 0; i < batch; i++) last = await request(server, '/', {...scene.options, agent}); return last; };
  },
  validate(result) {
    assert.equal(result.status, scene.status);
    assert.equal(result.body.toString(), 'a'.repeat(scene.length));
    assert.equal(result.headers['cache-control'], 'public, max-age=0');
    assert.equal(result.headers['last-modified'], 'Wed, 01 Jan 2025 00:00:00 GMT');
    assert.equal(result.headers.etag, 'W/"1000-1941f297c00"');
    assert.equal(result.headers['content-range'], scene.status === 206 ? 'bytes 0-1023/4096' : undefined);
    assert.equal(result.headers['content-length'], scene.status === 304 ? undefined : scene.status === 206 ? '1024' : '4096');
    assert.equal(result.headers['content-type'], scene.status === 304 ? undefined : 'application/octet-stream');
  },
}));
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: path.join(root, 'index.js'), cases,
  files: ['index.js', 'options.cjs', 'conditions.cjs', 'package.json', 'bench/steady.cjs', 'test/helpers.cjs', 'bench/previous.json',
    '../../scripts/send-conformance/package-lock.json', '../../scripts/send-conformance/node_modules/send/index.js'],
  async cleanup() {
    if (previousDirectory) fs.rmSync(previousDirectory, {recursive: true, force: true});
    for (const {server, agent, directory} of resources) {
      agent.destroy(); server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      fs.rmSync(directory, {recursive: true, force: true});
    }
  },
}).catch(error => {console.error(error); process.exitCode = 1;});
