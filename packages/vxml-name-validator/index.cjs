"use strict";

// XML 1.0, productions 4, 4a and 5. A colon is an ordinary Name
// character. Only the namespace-aware path treats it as a separator.
const START = 2,
  CONTINUE = 1;
const ascii = new Uint8Array(128);
ascii.fill(START, 65, 91);
ascii.fill(START, 97, 123);
ascii[58] = ascii[95] = START;
ascii.fill(CONTINUE, 48, 58);
ascii[45] = ascii[46] = CONTINUE;

function nonAscii(cp) {
  if (cp < 0xc0) return cp === 0xb7 ? CONTINUE : 0;
  if (cp < 0x300) return cp === 0xd7 || cp === 0xf7 ? 0 : START;
  if (cp < 0x370) return CONTINUE;
  if (cp < 0x2000) return cp === 0x37e ? 0 : START;
  if (cp === 0x203f || cp === 0x2040) return CONTINUE;
  return cp === 0x200c ||
    cp === 0x200d ||
    (cp >= 0x2070 && cp <= 0x218f) ||
    (cp >= 0x2c00 && cp <= 0x2fef) ||
    (cp >= 0x3001 && cp <= 0xd7ff) ||
    (cp >= 0xf900 && cp <= 0xfdcf) ||
    (cp >= 0xfdf0 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0xeffff)
    ? START
    : 0;
}

function scan(text, qualified) {
  let minimum = START;
  let separated = false;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (qualified && code === 58) {
      if (minimum === START || separated) return false;
      separated = true;
      minimum = START;
      continue;
    } else if (code < 128) {
      if (ascii[code] < minimum) return false;
    } else {
      const point = text.codePointAt(i);
      if (nonAscii(point) < minimum) return false;
      if (point > 0xffff) i++;
    }
    minimum = CONTINUE;
  }
  // Empty input and a dangling namespace separator both need a start.
  return minimum === CONTINUE;
}

exports.name = function name(value) {
  return scan(typeof value === "string" ? value : `${value}`, false);
};
exports.qname = function qname(value) {
  return scan(typeof value === "string" ? value : `${value}`, true);
};
