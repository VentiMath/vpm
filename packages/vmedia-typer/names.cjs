'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const alphabet = new Uint8Array(128);
for (const char of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') alphabet[char.charCodeAt(0)] = 7;
for (const char of '!#$&^_-') alphabet[char.charCodeAt(0)] = 3;
for (const char of '.+') alphabet[char.charCodeAt(0)] = 2;
function name(value, start, end, subtype) {
  if (end <= start || end - start > 127 || !(alphabet[value.charCodeAt(start)] & 4)) return false;
  const flag = subtype ? 2 : 1;
  for (let i = start + 1; i < end; i++) if (!(alphabet[value.charCodeAt(i)] & flag)) return false;
  return true;
}
function limits(value, spaces) {
  if (typeof value !== 'string') throw new TypeError('Media type must be a string');
  let start = 0, end = value.length;
  if (spaces) {
    while (value.charCodeAt(start) === 32) start++;
    while (end > start && value.charCodeAt(end - 1) === 32) end--;
  }
  const slash = value.indexOf('/', start);
  if (!name(value, start, slash, false) || !name(value, slash + 1, end, true)) return null;
  return {start, slash, end};
}
function valid(value, spaces) { return limits(value, spaces) !== null; }
function parse(value, spaces) {
  const span = limits(value, spaces);
  if (!span) throw new TypeError('Invalid media type');
  const type = value.slice(span.start, span.slash).toLowerCase();
  const full = value.slice(span.slash + 1, span.end).toLowerCase();
  const plus = full.lastIndexOf('+');
  return {type, subtype: plus < 0 ? full : full.slice(0, plus), suffix: plus < 0 ? undefined : full.slice(plus + 1)};
}
function format(value, legacy) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Media type must be an object');
  const {type, subtype, suffix} = value;
  if (typeof type !== 'string' || !name(type, 0, type.length, false)) throw new TypeError('Invalid type');
  if (typeof subtype !== 'string' || !name(subtype, 0, subtype.length, true)) throw new TypeError('Invalid subtype');
  let tail = subtype;
  if (suffix !== undefined && !(legacy && suffix === null)) {
    if (typeof suffix !== 'string') throw new TypeError('Invalid suffix');
    // A parsed suffix can be empty or start with punctuation. Preserve it,
    // without letting a second + move its boundary on a subsequent parse.
    for (let i = 0; i < suffix.length; i++) if (suffix.charCodeAt(i) === 43 || !(alphabet[suffix.charCodeAt(i)] & 2)) throw new TypeError('Invalid suffix');
    if (subtype.length + 1 + suffix.length > 127) throw new TypeError('Invalid subtype length');
    tail += '+' + suffix;
  }
  return type + '/' + tail;
}
module.exports = {valid, parse, format};
