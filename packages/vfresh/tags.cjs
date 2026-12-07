'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const wholeTag = /^(?:W\/)?"[\x21\x23-\x7e\x80-\xff]*"$/;
const invalidOpaque = /[^\x21\x23-\x7e\x80-\xff]/;
const space = code => code === 32 || code === 9;
function validTag(value) {
  return typeof value === 'string' && value.charCodeAt(value.length - 1) === 34 && wholeTag.test(value);
}
function matches(field, target, strong) {
  if (!validTag(target)) return false;
  const weakTarget = target.startsWith('W/');
  if (strong && weakTarget) return false;
  const opaque = weakTarget ? target.slice(2) : target;
  if (field === target || field === opaque || !strong && field === 'W/' + opaque) return true;
  let cursor = 0, found = false;
  while (cursor < field.length) {
    while (space(field.charCodeAt(cursor)) || field.charCodeAt(cursor) === 44) cursor++;
    if (cursor === field.length) break;
    const weak = field.startsWith('W/', cursor);
    if (weak) cursor += 2;
    if (field.charCodeAt(cursor) !== 34) return false;
    const close = field.indexOf('"', cursor + 1);
    if (close < 0 || invalidOpaque.test(field.slice(cursor + 1, close))) return false;
    if (!(strong && weak) && close - cursor + 1 === opaque.length && field.startsWith(opaque, cursor)) found = true;
    cursor = close + 1;
    while (space(field.charCodeAt(cursor))) cursor++;
    if (cursor < field.length && field.charCodeAt(cursor) !== 44) return false;
  }
  return found;
}
function field(value, list) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
    if (value.length === 1) return value[0];
    if (list) return value.join(',');
  }
}
function trim(value) {
  let start = 0, end = value.length;
  while (start < end && space(value.charCodeAt(start))) start++;
  while (end > start && space(value.charCodeAt(end - 1))) end--;
  return value.slice(start, end);
}
module.exports = {validTag, matches, field, trim};
