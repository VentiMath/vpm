'use strict';

function charset(value = 'utf-8') {
  if (value === 'utf-8' || value === 'iso-8859-1') return value;
  throw new TypeError('The charset option must be either utf-8, iso-8859-1, or undefined');
}

function decode(value, _, encoding) {
  const text = value.includes('+') ? value.replaceAll('+', ' ') : value;
  if (!text.includes('%')) return text;
  if (encoding === 'iso-8859-1') {
    return text.replace(/%([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  try { return decodeURIComponent(text); } catch { return text; }
}

const hex = Array.from({ length: 256 }, (_, n) => '%' + n.toString(16).toUpperCase().padStart(2, '0'));
const escape = char => hex[char.charCodeAt(0)];
const additional = { RFC3986: /[!'()*]/g, RFC1738: /[!'*]/g, WHATWG: /[!'()~]/g };

function encode(value, _, encoding, kind, format = 'RFC3986') {
  const source = String(value);
  if (!/[^A-Za-z0-9_.-]/.test(source)) return source;
  const text = source.toWellFormed();
  if (encoding === 'iso-8859-1') {
    return text.replace(/[^a-zA-Z0-9@*_./-]/gu, ch => {
      const point = ch.codePointAt(0);
      return point < 256 ? hex[point] : '%26%23' + point + '%3B';
    });
  }
  return encodeURIComponent(text).replace(additional[format], escape);
}

function flag(value, option) {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new TypeError('`' + option + '` option can only be `true` or `false`, when provided');
  }
  return !!value;
}
module.exports = { charset, encode, decode, flag };
