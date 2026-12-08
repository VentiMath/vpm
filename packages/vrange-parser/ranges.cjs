"use strict";
// Saturation preserves comparisons within the safe range without allocating
// BigInts for unbounded decimal input. Continue scanning after saturation.
const overflow = Number.MAX_SAFE_INTEGER + 1;
const token = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
function decimal(text, begin, end) {
  let value = 0;
  for (let i = begin; i < end; i++) {
    const digit = text.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return -1;
    if (value < overflow) value = Math.min(overflow, value * 10 + digit);
  }
  return value;
}
function scan(size, text, legacy) {
  if (!Number.isSafeInteger(size) || size < 0) {
    throw new TypeError(typeof size === 'number' ? `Invalid size: ${size}` : 'Invalid size');
  }
  if (typeof text !== 'string') throw new TypeError('Range header must be a string');
  const equals = text.indexOf('=');
  const result = { code: 0, type: equals < 0 ? '' : text.slice(0, equals).toLowerCase(), ranges: [] };
  if (equals < 1 || !token.test(result.type)) { result.code = 1; return result; }
  let seen = false;
  for (let offset = equals + 1; offset <= text.length;) {
    const comma = text.indexOf(',', offset);
    let begin = offset, end = comma < 0 ? text.length : comma;
    offset = end + 1;
    while (begin < end && (text.charCodeAt(begin) === 32 || text.charCodeAt(begin) === 9)) begin++;
    while (end > begin && (text.charCodeAt(end - 1) === 32 || text.charCodeAt(end - 1) === 9)) end--;
    if (begin === end) continue;
    seen = true;
    const dash = text.indexOf('-', begin);
    if (dash < begin || dash >= end || (dash === begin && dash + 1 === end)) { result.code |= 1; continue; }
    const left = decimal(text, begin, dash), right = decimal(text, dash + 1, end);
    if (left < 0 || right < 0) { result.code |= 1; continue; }
    let start, finish;
    if (dash === begin) {
      if (right === 0) { result.code |= 2; continue; }
      if (size === 0) { if (legacy) result.code |= 2; continue; }
      start = Math.max(0, size - right); finish = size - 1;
    } else {
      if (dash + 1 < end && left > right) { result.code |= legacy ? 2 : 1; continue; }
      if (left >= size) { result.code |= 2; continue; }
      start = left; finish = dash + 1 === end ? size - 1 : Math.min(right, size - 1);
    }
    result.ranges.push({ start, end: finish });
  }
  if (!seen) result.code |= 1;
  return result;
}
function snapshot(ranges) {
  if (!Array.isArray(ranges)) throw new TypeError('Ranges must be an array');
  const count = ranges.length, out = new Array(count);
  for (let index = 0; index < count; index++) {
    const range = ranges[index];
    if (!range || typeof range !== 'object') throw new TypeError('Invalid range');
    const start = range.start, end = range.end;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start) throw new TypeError('Invalid range bounds');
    out[index] = { start, end, index };
  }
  return out;
}
function combineRanges(ranges) {
  const ordered = snapshot(ranges);
  if (ordered.length < 2) return ordered;
  ordered.sort((a, b) => a.start - b.start || a.index - b.index);
  const merged = [];
  let group = ordered[0];
  for (let i = 1; i < ordered.length; i++) {
    const next = ordered[i];
    if (next.start - group.end <= 1) {
      if (next.end > group.end) group.end = next.end;
      if (next.index < group.index) group.index = next.index;
    } else { merged.push(group); group = next; }
  }
  merged.push(group);
  return merged.sort((a, b) => a.index - b.index);
}
function format(value) {
  if (!value || typeof value !== 'object') throw new TypeError('Range result required');
  const type = value.type;
  if (typeof type !== 'string' || !token.test(type)) throw new TypeError('Invalid range unit');
  const ranges = snapshot(value.ranges);
  if (!ranges.length) throw new TypeError('At least one range required');
  return type + '=' + ranges.map(range => range.start + '-' + range.end).join(',');
}
exports.scan = scan;
exports.format = format;
exports.combineRanges = combineRanges;
