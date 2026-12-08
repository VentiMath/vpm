"use strict";
const token = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const unsafeHeader = /[^\t\x20-\x7e\x80-\xff]/;
// A list parser, not a validator: existing malformed members remain visible.
function parse(header) {
  if (typeof header !== 'string') throw new TypeError('header must be a string');
  const fields = [];
  for (let offset = 0; offset <= header.length;) {
    const comma = header.indexOf(',', offset);
    let begin = offset, end = comma < 0 ? header.length : comma;
    offset = end + 1;
    while (begin < end && (header.charCodeAt(begin) === 32 || header.charCodeAt(begin) === 9)) begin++;
    while (end > begin && (header.charCodeAt(end - 1) === 32 || header.charCodeAt(end - 1) === 9)) end--;
    if (begin < end) fields.push(header.slice(begin, end));
  }
  return fields;
}
function checked(fields) {
  if (!Array.isArray(fields)) throw new TypeError('fields must be an array');
  const length = fields.length, result = new Array(length);
  for (let i = 0; i < length; i++) {
    const field = fields[i];
    if (typeof field !== 'string' || !token.test(field)) throw new TypeError('field contains an invalid name');
    result[i] = field;
  }
  return result;
}
function format(fields) { return checked(fields).join(', '); }
function append(header, field, strictEmpty) {
  if (typeof header !== 'string') throw new TypeError('header must be a string');
  if (unsafeHeader.test(header)) throw new TypeError('header contains an invalid character');
  let names;
  if (typeof field === 'string') {
    if (token.test(field)) names = [field];
    else {
      names = checked(parse(field));
      if (strictEmpty && !names.length) throw new TypeError('field contains an invalid name');
    }
  } else names = checked(field);

  // Snapshot and validate the entire input before wildcard/duplicate shortcuts.
  const existing = parse(header), keys = existing.map(name => name.toLowerCase());
  if (keys.includes('*') || names.includes('*')) return '*';
  if (!names.length) return header;
  let output = existing.length ? header : '';
  const seen = keys.length + names.length > 16 ? new Set(keys) : null;
  for (const name of names) {
    const key = name.toLowerCase();
    if (seen ? seen.has(key) : keys.includes(key)) continue;
    if (seen) seen.add(key); else keys.push(key);
    output += (output ? ', ' : '') + name;
  }
  return output;
}
function vary(res, field, legacy) {
  if (res == null) throw new TypeError('response with header methods required');
  const get = res.getHeader, set = res.setHeader;
  if (typeof get !== 'function' || typeof set !== 'function') throw new TypeError('response with header methods required');
  const value = get.call(res, 'Vary');
  const header = Array.isArray(value) ? value.join(', ') : (legacy ? !value : value == null) ? '' : String(value);
  const next = append(header, field, legacy);
  if (next !== header) set.call(res, 'Vary', next);
}
exports.parse = parse;
exports.format = format;
exports.append = append;
exports.vary = vary;
