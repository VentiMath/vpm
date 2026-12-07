"use strict";

// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
// Search unchanged spans natively; encode bounded runs of unsafe characters.
// A percent escape is a token, so its two digits cannot join another run.
const candidate = /[\x00-\x20"<>`{}\x7f-\uffff]|%(?![0-9a-fA-F]{2})/g;
const unsafe = new Uint8Array(128);
for (let code = 0; code <= 32; code++) unsafe[code] = 1;
for (const code of [34, 37, 60, 62, 96, 123, 125, 127]) unsafe[code] = 1;
const isHex = code => code >= 48 && code <= 57 || (code | 32) >= 97 && (code | 32) <= 102;

function encodeUrl(url) {
  if (typeof url !== 'string') throw new TypeError('URL must be a string');
  let start = 0, result = '';
  candidate.lastIndex = 0;
  while (candidate.test(url)) {
    const at = candidate.lastIndex - 1;
    let end = at + 1;
    // Bound native encoder input and preserve a surrogate pair at the boundary.
    const stop = Math.min(url.length, at + 4096);
    while (end < stop) {
      const code = url.charCodeAt(end);
      if (code < 128 && !unsafe[code]) break;
      if (code === 37 && isHex(url.charCodeAt(end + 1)) && isHex(url.charCodeAt(end + 2))) break;
      end++;
    }
    const last = url.charCodeAt(end - 1), next = url.charCodeAt(end);
    if (last >= 0xd800 && last <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) end++;
    result += url.slice(start, at) + encodeURI(url.slice(at, end).toWellFormed());
    start = candidate.lastIndex = end;
  }
  return start === 0 ? url : result + url.slice(start);
}
exports.encodeUrl = encodeUrl;
