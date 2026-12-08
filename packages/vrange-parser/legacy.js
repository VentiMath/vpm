"use strict";
const { scan, combineRanges } = require('./ranges.cjs');
module.exports = function rangeParser(size, text, options) {
  const parsed = scan(size, text, true);
  if (parsed.code & 1) return -2;
  if (!parsed.ranges.length) return -1;
  const ranges = options && options.combine
    ? combineRanges(parsed.ranges).map(({ start, end }) => ({ start, end }))
    : parsed.ranges;
  ranges.type = parsed.type;
  return ranges;
};
