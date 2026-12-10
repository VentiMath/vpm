'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const tokens = new Uint8Array(128);
for (const char of "!#$%&'*+-.^_`|~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz") {
  tokens[char.charCodeAt(0)] = 1;
}
const space = code => code === 32 || code === 9;
const quotedByte = code => code === 9 || (code >= 32 && code <= 255 && code !== 127);

// The default charset/extension APIs intentionally accept a leading type even
// when the remaining header is malformed. They need no parameter allocation.
function leadingType(value) {
  const text = value.trimStart(), end = text.search(/[;\s]/);
  return (end < 0 ? text : text.slice(0, end)).toLowerCase();
}

// -1 = malformed, 0 = valid without charset, 1 = valid with one charset.
// Invalid input follows the caller's historical fallback. No suffix is rescanned
// for each parameter, no RegExp.lastIndex is shared, and quoted values are never
// mistaken for names. Duplicate charset fields deliberately use the fallback.
function charsetParameter(header) {
  let index = 0, found = false;
  const length = header.length;
  const skipSpace = () => { while (space(header.charCodeAt(index))) index++; };
  const readToken = () => {
    const start = index;
    while (tokens[header.charCodeAt(index)] === 1) index++;
    return index > start;
  };
  skipSpace();
  if (!readToken() || header.charCodeAt(index++) !== 47 || !readToken()) return -1;
  skipSpace();
  while (index < length) {
    if (header.charCodeAt(index++) !== 59) return -1;
    skipSpace();
    if (index === length || header.charCodeAt(index) === 59) continue;
    const nameStart = index;
    if (!readToken()) return -1;
    const nameEnd = index;
    if (header.charCodeAt(index++) !== 61) return -1;
    if (header.charCodeAt(index) === 34) {
      index++;
      let closed = false;
      while (index < length) {
        const code = header.charCodeAt(index++);
        if (code === 34) { closed = true; break; }
        if (code === 92) {
          if (!quotedByte(header.charCodeAt(index++))) return -1;
        } else if (!quotedByte(code)) return -1;
      }
      if (!closed) return -1;
    } else if (!readToken()) return -1;
    if (header.slice(nameStart, nameEnd).toLowerCase() === 'charset') {
      if (found) return -1;
      found = true;
    }
    skipSpace();
  }
  return found ? 1 : 0;
}

module.exports = { leadingType, charsetParameter };
