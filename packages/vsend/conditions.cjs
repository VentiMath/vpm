'use strict';
// VPM's existing strong-validator rules, retained across the sender rewrite.
const strongTag = /^"[\x21\x23-\x7e\x80-\xff]*"$/;
function httpDate(value) { return typeof value === 'string' ? Date.parse(value) : NaN; }
function ows(code) { return code === 32 || code === 9; }
function trimOWS(value) {
  let start = 0; let end = value.length;
  while (start < end && ows(value.charCodeAt(start))) start++;
  while (end > start && ows(value.charCodeAt(end - 1))) end--;
  return value.slice(start, end);
}
function validStrong(value) { return typeof value === 'string' && value.endsWith('"') && strongTag.test(value); }
function matchesStrong(value, tag) {
  if (Array.isArray(value) && value.every(item => typeof item === 'string')) value = value.join(',');
  if (typeof value !== 'string') return false;
  if (trimOWS(value) === '*') return true; // A file has already been found, even without an ETag.
  let index = 0; let matched = false;
  while (index < value.length) {
    while (ows(value.charCodeAt(index)) || value[index] === ',') index++;
    if (index === value.length) break;
    const weak = value.startsWith('W/', index);
    if (weak) index += 2;
    const start = index;
    if (value.charCodeAt(index++) !== 34) return false;
    while (index < value.length && value.charCodeAt(index) !== 34) {
      const code = value.charCodeAt(index++);
      if (!(code === 33 || code >= 35 && code <= 126 || code >= 128 && code <= 255)) return false;
    }
    if (index === value.length) return false;
    index++;
    if (!weak && value.slice(start, index) === tag) matched = true;
    while (ows(value.charCodeAt(index))) index++;
    if (index < value.length && value[index] !== ',') return false;
  }
  return validStrong(tag) && matched;
}

module.exports = {httpDate, trimOWS, validStrong, matchesStrong};
