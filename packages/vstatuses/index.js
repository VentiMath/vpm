"use strict";
// Protocol reason phrases are attributed data; executable lookup code is VPM-owned.
const message = Object.create(null);
for (const [key, phrase] of Object.entries(require('./codes.json'))) message[key] = phrase;
const codes = Object.freeze(Object.keys(message).map(Number));
const empty = new Set([204, 205, 304]);
const redirect = new Set([300, 301, 302, 303, 307, 308]);
const retry = new Set([502, 503, 504]);
module.exports = Object.freeze({
  message: Object.freeze(message), codes,
  isEmpty: code => empty.has(code),
  isRedirect: code => redirect.has(code),
  isRetry: code => retry.has(code),
});
