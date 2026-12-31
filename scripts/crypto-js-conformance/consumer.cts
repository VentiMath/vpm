import api = require("vcrypto-js");
import hash = require("vcrypto-js/sha256");
import sign = require("vcrypto-js/hmac-sha256");
import b64 = require("vcrypto-js/enc-base64");
import utf8 = require("vcrypto-js/enc-utf8");
import hex = require("vcrypto-js/enc-hex");
const payload: api.WordArray = utf8.parse("fixture");
const digest: string = hash(payload).toString(hex);
const encoded: string = b64.stringify(sign(digest, "fixture-key"));
api.WordArray.create().concat(encoded);
// @ts-expect-error require returns the callable itself
hash.default("text");
// @ts-expect-error the key is required
sign("text");
// @ts-expect-error encode a WordArray or bytes rather than a JavaScript string
b64.stringify("text");
