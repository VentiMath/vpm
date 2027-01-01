import assert from "node:assert/strict";
import { createRequire } from "node:module";
import api from "vcrypto-js";
import hash from "vcrypto-js/sha256";
import hmac from "vcrypto-js/hmac-sha256";
import Utf8 from "vcrypto-js/enc-utf8";
import Base64 from "vcrypto-js/enc-base64";

const require = createRequire(import.meta.url);
assert.equal(require("vcrypto-js/sha256"), hash);
assert.equal(api.SHA256, hash);
assert.equal(api.HmacSHA256, hmac);
assert.match(require.resolve("vcrypto-js/sha256"), /sha256[.]native[.]cjs$/);
assert.equal(
  hash("abc").toString(),
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
);
assert.equal(
  hmac("what do ya want for nothing?", "Jefe").toString(),
  "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
);
assert.equal(Utf8.stringify(Base64.parse(Base64.stringify(Utf8.parse("α Math")))), "α Math");
assert.equal(require("vcrypto-js/package.json").dependencies, undefined);
console.log("packed hash and encoding subpaths pass");
