"use strict";
const {pages, blocks} = require('./width-data.cjs');
const names = ['neutral', 'narrow', 'ambiguous', 'halfwidth', 'wide', 'fullwidth'];
function category(codePoint) {
  // Upstream accepts safe integers outside Unicode and calls them neutral.
  if (codePoint < 0 || codePoint > 0x10ffff) return 0;
  const page = pages[codePoint >>> 8];
  return page < 6 ? page : blocks.charCodeAt(((page - 6) << 8) | (codePoint & 255)) - 48;
}
function validate(codePoint) {
  if (!Number.isSafeInteger(codePoint)) throw new TypeError('Expected a code point, got `' + typeof codePoint + '`.');
}
function eastAsianWidthType(codePoint) {
  validate(codePoint);
  return names[category(codePoint)];
}
function eastAsianWidth(codePoint, {ambiguousAsWide = false} = {}) {
  validate(codePoint);
  // All safe integers below the first ambiguous code point are one column.
  if (codePoint < 0xa1) return 1;
  const value = category(codePoint);
  return value >= 4 || value === 2 && ambiguousAsWide ? 2 : 1;
}
module.exports = {eastAsianWidth, eastAsianWidthType};
