"use strict";

// PCENChar includes ASCII digits and punctuation after the first letter.
const ascii = new Uint8Array(128);
ascii.fill(1, 97, 123);
ascii.fill(1, 48, 58);
ascii[46] = ascii[95] = 1;

function unicode(cp) {
  if (cp >= 0x10000) return cp <= 0xeffff;
  if (cp <= 0x1fff) {
    return (
      cp === 0xb7 || (cp >= 0xc0 && cp !== 0xd7 && cp !== 0xf7 && cp !== 0x37e)
    );
  }
  return (
    cp === 0x200c ||
    cp === 0x200d ||
    (cp >= 0x203f && cp <= 0x2040) ||
    (cp >= 0x2070 && cp <= 0x218f) ||
    (cp >= 0x2c00 && cp <= 0x2fef) ||
    (cp >= 0x3001 && cp <= 0xd7ff) ||
    (cp >= 0xf900 && cp <= 0xfdcf) ||
    (cp >= 0xfdf0 && cp <= 0xfffd)
  );
}

function isPotentialCustomElementName(value) {
  const text = typeof value === "string" ? value : `${value}`;
  if (text.length < 2) return false;
  const first = text.charCodeAt(0);
  if (first < 97 || first > 122) return false;
  // Record the separator while checking characters, including a non-ASCII prefix.
  let hyphen = false;
  for (let i = 1; i < text.length; i++) {
    const code = text.codePointAt(i);
    if (code === 45) {
      hyphen = true;
    } else if (code < 128) {
      if (!ascii[code]) return false;
    } else {
      if (!unicode(code)) return false;
      if (code > 0xffff) i++;
    }
  }
  return hyphen;
}
module.exports = isPotentialCustomElementName;
