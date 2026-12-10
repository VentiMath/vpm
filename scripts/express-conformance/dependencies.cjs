'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = function dependencies(temporary, bun = !!process.versions.bun) {
  const source = path.join(__dirname, 'node_modules');
  const destination = path.join(temporary, 'node_modules');
  fs.mkdirSync(destination);
  for (const entry of fs.readdirSync(source)) {
    if (entry === 'supertest') fs.cpSync(path.join(source, entry), path.join(destination, entry), { recursive: true });
    else fs.symlinkSync(path.join(source, entry), path.join(destination, entry));
  }
  // Supertest 6.3.4 uses Node's private _handle to decide whether to close the
  // ephemeral server. Bun has no _handle, so the unchanged guard leaks it.
  // Use the public listening state in this disposable test-only copy. Both
  // upstream and VPM run through exactly the same patched transport helper.
  const file = path.join(destination, 'supertest/lib/test.js');
  const text = fs.readFileSync(file, 'utf8');
  const before = 'if (server && server._handle) return server.close(localAssert);';
  assert.equal(text.split(before).length, 2, 'Supertest close-guard fixture drift');
  const address = "return protocol + '://127.0.0.1:' + port + path;";
  assert.equal(text.split(address).length, 2, 'Supertest address fixture drift');
  // On macOS an IPv6 wildcard listener can share its port with an unrelated
  // IPv4 loopback listener. Use the family the test server actually bound.
  const corrected = text.replace(address, "const host = app.address().family === 'IPv6' ? '[::1]' : '127.0.0.1'; return protocol + '://' + host + ':' + port + path;");
  fs.writeFileSync(file, bun ? corrected.replace(before, 'if (server && server.listening) return server.close(localAssert);') : corrected);
  // The two req.ip checks derive their expected client address from the server
  // family. IPv6 clients now originate from ::1, not IPv4-mapped 127.0.0.1.
  // Correct this transport fixture for both controls, preserving exact checks.
  const ipTest = path.join(temporary, 'test/req.ip.js');
  if (fs.existsSync(ipTest)) {
    const ipSource = fs.readFileSync(ipTest, 'utf8');
    const mapped = "? '::ffff:127.0.0.1'";
    assert.equal(ipSource.split(mapped).length, 2, 'Express client-address fixture drift');
    fs.writeFileSync(ipTest, ipSource.replace(mapped, "? '::1'"));
  }
};
