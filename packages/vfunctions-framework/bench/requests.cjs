'use strict';

const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const consumer = path.resolve(root, '../../scripts/consumers');
const upstream = path.join(consumer, 'node_modules/@google-cloud/functions-framework');
assert.equal(require(path.join(upstream, 'package.json')).version, '5.0.2');
const listeners = [];

function request(options, body) {
  return new Promise((resolve, reject) => {
    const call = http.request(options, res => {
      let payload = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { payload += chunk; });
      res.once('error', reject);
      res.once('end', () => resolve([res.statusCode, payload]));
    });
    call.setTimeout(5000, () => call.destroy(new Error('stalled request')));
    call.once('error', reject);
    call.end(body);
  });
}

const dependencies = new Set();
function collect(dir) {
  const fs = require('node:fs');
  for (const file of fs.readdirSync(path.join(root, dir))) {
    if (/\.(?:c?js|json)$/.test(file) || file === 'lib' || file === 'encodings') dependencies.add(path.join(dir, file));
  }
  for (const name of Object.keys(require(path.join(root, dir, 'package.json')).dependencies || {})) {
    if (!dependencies.has('../' + name + '/package.json')) collect('../' + name);
  }
}
collect('.');
require('../../../scripts/bench-process.cjs').run({
  root, upstream: path.join(upstream, 'build/src'), vpm: path.join(root, 'lib'),
  files: ['bench/requests.cjs', 'bench/workloads.cjs', '../../scripts/consumers/package-lock.json', ...dependencies],
  // On Bun the 5.0.2 CloudEvent control throws in process.domain.bind.
  cases: require('./workloads.cjs').filter(entry => !process.versions.bun || !entry.signatureType).map(entry => ({
    name: entry.name, async: true,
    async make(dir) {
      const { getServer } = require(path.join(dir, 'server'));
      const options = require(path.join(dir, 'options')).parseOptions([], {});
      const server = getServer(entry.handler, { ...options, signatureType: entry.signatureType || 'http' });
      const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
      listeners.push({ server, agent });
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      const config = { agent, host: '127.0.0.1', port: server.address().port, path: entry.path || '/',
        method: entry.body ? 'POST' : 'GET', headers: entry.headers };
      return () => request(config, entry.body);
    },
    validate(value) { assert.deepEqual(value, [200, entry.expected]); },
  })),
  async cleanup() {
    for (const { server, agent } of listeners) {
      agent.destroy();
      server.closeAllConnections();
      server.close();
    }
  },
}).catch(error => { console.error(error); process.exitCode = 1; });
