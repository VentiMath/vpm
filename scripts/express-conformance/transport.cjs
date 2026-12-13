'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { createRequire } = require('node:module');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'vpm-supertest-transport-'));
const original = require('./node_modules/supertest');
require('./dependencies.cjs')(directory);
const corrected = createRequire(directory + '/package.json')('supertest');
async function run() {
  const foreign = http.createServer((request, response) => response.end('unrelated IPv4'));
  const target = http.createServer((request, response) => response.end('expected IPv6'));
  try {
    foreign.listen(0, '127.0.0.1'); await once(foreign, 'listening');
    // Wildcard IPv6 can also claim IPv4 on Bun/Linux. Distinct loopback
    // addresses exercise the same wrong-family request without that ambiguity.
    target.listen(foreign.address().port, '::1');
    await once(target, 'listening');
    assert.equal(target.address().family, 'IPv6');
    assert.equal((await original(target).get('/')).text, 'unrelated IPv4');
    assert.equal((await corrected(target).get('/')).text, 'expected IPv6');
  } finally {
    for (const server of [foreign, target]) if (server.listening) await new Promise(resolve => server.close(resolve));
  }
  // Both explicit IPv4 listeners and automatically created ephemeral listeners
  // still work, and the latter close on both runtimes (including Bun).
  for (const explicit of [true, false]) {
    const server = http.createServer((request, response) => response.end('own server'));
    try {
      if (explicit) { server.listen(0, '127.0.0.1'); await once(server, 'listening'); }
      assert.equal((await corrected(server).get('/')).text, 'own server');
      assert.equal(server.listening, explicit);
    } finally { if (server.listening) await new Promise(resolve => server.close(resolve)); }
  }
  console.log('Supertest: IPv4/IPv6 same-port isolation, explicit IPv4 and ephemeral cleanup pass.');
}
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => fs.rmSync(directory, { recursive: true, force: true }));
