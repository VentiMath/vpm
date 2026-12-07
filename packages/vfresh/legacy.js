'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const {matches, field, trim} = require('./tags.cjs');
const unquotedNoCache = /(?:^|,)[ \t]*no-cache[ \t]*(?:=|,|$)/i;
function noCache(value) {
  if (!value.includes('"')) return unquotedNoCache.test(value);
  let from = 0, quoted = false;
  for (let at = 0; at <= value.length; at++) {
    const code = value.charCodeAt(at);
    if (quoted && code === 92) { at++; continue; }
    if (code === 34) quoted = !quoted;
    if (at === value.length || code === 44 && !quoted) {
      const directive = value.slice(from, at);
      const equals = directive.indexOf('=');
      if (trim(equals < 0 ? directive : directive.slice(0, equals)).toLowerCase() === 'no-cache') return true;
      from = at + 1;
    }
  }
  return false;
}
module.exports = function fresh(request, response) {
  const match = request['if-none-match'];
  const since = request['if-modified-since'];
  const hasMatch = match !== undefined && match !== '';
  if (!hasMatch && !since) return false;
  const control = field(request['cache-control'], true);
  if (control && noCache(control)) return false;
  if (hasMatch) {
    const value = field(match, true);
    return value !== undefined && (trim(value) === '*' || matches(value, response.etag, false));
  }
  const last = response['last-modified'];
  return typeof since === 'string' && typeof last === 'string' && Date.parse(last) <= Date.parse(since);
};
