"use strict";

// The grammar is expressed as inclusive Unicode ranges. The same ranges
// feed the saxes point predicates and character classes for whole tokens.
const whitespace = [32, 10, 13, 9];
const space = whitespace.map((c) => [c, c]);
const high = [
  [0xe000, 0xfffd],
  [0x10000, 0x10ffff],
];
const legal10 = [[9, 10], [13, 13], [32, 0xd7ff], ...high];
const legal11 = [[1, 0xd7ff], ...high];
const restricted = [
  [1, 8],
  [11, 12],
  [14, 31],
  [127, 132],
  [134, 159],
];
const initial = [
  [65, 90],
  [95, 95],
  [97, 122],
  [0xc0, 0xd6],
  [0xd8, 0xf6],
  [0xf8, 0x2ff],
  [0x370, 0x37d],
  [0x37f, 0x1fff],
  [0x200c, 0x200d],
  [0x2070, 0x218f],
  [0x2c00, 0x2fef],
  [0x3001, 0xd7ff],
  [0xf900, 0xfdcf],
  [0xfdf0, 0xfffd],
  [0x10000, 0xeffff],
];
const continuation = [
  [45, 46],
  [48, 57],
  [0xb7, 0xb7],
  [0x300, 0x36f],
  [0x203f, 0x2040],
];
const colon = [[58, 58]];
function ranges(list) {
  const escape = (n) => "\\u{" + n.toString(16) + "}";
  return list
    .map(([a, b]) => (a === b ? escape(a) : escape(a) + "-" + escape(b)))
    .join("");
}
const single = (chars) => new RegExp("^[" + chars + "]$", "u");
const word = (start, rest) =>
  new RegExp("^[" + start + "][" + rest + "]*$", "u");

// The name class is uniform above the BMP until the last permitted
// plane. A shared table handles the irregular BMP intervals.
const names = new Uint8Array(0x10000);
for (const [a, b] of initial) if (a < names.length) names.fill(2, a, b + 1);
for (const [a, b] of continuation) names.fill(1, a, b + 1);
function isNCNameStartChar(n) {
  return Number.isInteger(n) && (n < 0x10000 ? names[n] === 2 : n <= 0xeffff);
}
function isNCNameChar(n) {
  return Number.isInteger(n) && (n < 0x10000 ? names[n] > 0 : n <= 0xeffff);
}
function isNameStartChar(n) {
  return n === 58 || isNCNameStartChar(n);
}
function isNameChar(n) {
  return n === 58 || isNCNameChar(n);
}
function isS(n) {
  return n === 32 || n === 9 || n === 10 || n === 13;
}
function outsideControls(n) {
  return (
    n <= 0xd7ff ||
    (n >= 0xe000 && n <= 0xfffd) ||
    (n >= 0x10000 && n <= 0x10ffff)
  );
}
function isChar10(n) {
  return (
    Number.isInteger(n) &&
    (n < 32 ? n === 9 || n === 10 || n === 13 : outsideControls(n))
  );
}
function isChar11(n) {
  return Number.isInteger(n) && n > 0 && outsideControls(n);
}
function isRestrictedChar(n) {
  return (
    Number.isInteger(n) &&
    (n < 32 ? n > 0 && !isS(n) : n >= 127 && n <= 159 && n !== 133)
  );
}
const nc = ranges(initial),
  rest = ranges(continuation),
  start = nc + ranges(colon);
const s = ranges(space);
const shared = {
  S: s,
  S_LIST: Object.freeze(whitespace),
  S_RE: new RegExp("^[" + s + "]+$", "u"),
  isS,
  NAME_START_CHAR: start,
  NAME_CHAR: start + rest,
  NAME_START_CHAR_RE: single(start),
  NAME_CHAR_RE: single(start + rest),
  NAME_RE: word(start, start + rest),
  NMTOKEN_RE: new RegExp("^[" + start + rest + "]+$", "u"),
  isNameStartChar,
  isNameChar,
};
const ten = ranges(legal10),
  eleven = ranges(legal11),
  restrictedSet = ranges(restricted);
exports.XML_1_0 = {
  ED5: { ...shared, CHAR: ten, CHAR_RE: single(ten), isChar: isChar10 },
};
exports.XML_1_1 = {
  ED2: {
    ...shared,
    CHAR: eleven,
    CHAR_RE: single(eleven),
    isChar: isChar11,
    RESTRICTED_CHAR: restrictedSet,
    RESTRICTED_CHAR_RE: single(restrictedSet),
    isRestrictedChar,
    isCharAndNotRestricted: (n) => isChar11(n) && !isRestrictedChar(n),
  },
};
exports.XMLNS_1_0 = {
  ED3: {
    NC_NAME_START_CHAR: nc,
    NC_NAME_CHAR: nc + rest,
    NC_NAME_START_CHAR_RE: single(nc),
    NC_NAME_CHAR_RE: single(nc + rest),
    NC_NAME_RE: word(nc, nc + rest),
    isNCNameStartChar,
    isNCNameChar,
  },
};
