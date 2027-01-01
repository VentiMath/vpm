'use strict';
// The Google Auth distribution imports this codec via its browser adapter.
// Exercise that adapter explicitly without attributing browser work to Node.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const {owner} = require('../google-http-conformance/installed.cjs');
module.exports = function googleAuthCodec(root) {
  const copies = new Set();
  const legacy = owner(owner(root, '@google-cloud/firestore-api'), 'google-gax');
  for (const parent of [root, owner(root, '@google-cloud/storage'), owner(root, 'google-gax'), legacy]) {
    const auth = owner(parent, 'google-auth-library');
    const file = auth.resolve('./package.json');
    if (copies.has(file)) continue;
    copies.add(file);
    assert.equal(auth('base64-js/package.json').name, 'vbase64-js');
    const {BrowserCrypto} = auth('./build/src/crypto/browser/crypto.js');
    const codec = BrowserCrypto.prototype;
    for (const value of ['', 'x', 'ab', 'abc', '資料 🧮', '¡'.repeat(35000)]) {
      const encoded = Buffer.from(value).toString('base64');
      assert.equal(codec.encodeBase64StringUtf8(value), encoded);
      assert.equal(codec.decodeBase64StringUtf8(encoded), value);
      assert.equal(codec.decodeBase64StringUtf8(Buffer.from(value).toString('base64url')), value);
    }
    console.log('Checked browser text conversion on google-auth-library', auth('./package.json').version);
  }
};
if (require.main === module) module.exports(createRequire(path.resolve(process.argv[2], 'package.json')));
