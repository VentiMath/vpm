'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

module.exports = function dependencies(temporary, bun = !!process.versions.bun) {
  const source = path.join(__dirname, 'node_modules');
  const destination = path.join(temporary, 'node_modules');
  if (!bun) {
    fs.symlinkSync(source, destination, 'dir');
    return;
  }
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
  fs.writeFileSync(file, text.replace(before, 'if (server && server.listening) return server.close(localAssert);'));
};
