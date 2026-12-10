'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const { extname } = require('node:path');
const catalogue = require('./catalog.cjs')(require('vmime-db'));
const { leadingType, charsetParameter } = require('./header.cjs');
const { types, extensions, headers, charsets: defaults } = catalogue;

function charset(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (defaults[value] !== undefined) return defaults[value];
  const type = leadingType(value);
  return defaults[type] || (type.startsWith('text/') ? 'UTF-8' : false);
}

function extension(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  return (extensions[value] || extensions[leadingType(value)])?.[0] || false;
}

function lookup(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  // Bare and dotted extensions are overwhelmingly common in Express and send.
  // A miss still uses the platform's path semantics, including Windows paths.
  if (value.indexOf('.', 1) < 0) {
    const direct = types[(value.charCodeAt(0) === 46 ? value.slice(1) : value).toLowerCase()];
    if (direct) return direct;
  }
  return types[extname('x.' + value).slice(1).toLowerCase()] || false;
}

function contentType(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (!value.includes('/')) {
    const type = lookup(value);
    return type ? headers[type] : false;
  }
  if (headers[value]) return headers[value];
  const defaultValue = charset(value);
  if (!defaultValue) return value;
  // Without the name anywhere in the input, both valid syntax and historical
  // malformed-header recovery append the same default. Avoid parsing unrelated
  // parameters; headers mentioning charset still need the full quoted scanner.
  const parameter = /charset/i.test(value) ? charsetParameter(value) : 0;
  if (parameter === 1 || (parameter === -1 && value.includes('charset'))) return value;
  return value + '; charset=' + defaultValue.toLowerCase();
}

exports.charset = charset;
exports.charsets = Object.freeze({ lookup: charset });
exports.contentType = contentType;
exports.extension = extension;
exports.extensions = extensions;
exports.lookup = lookup;
exports.types = types;
Object.freeze(exports);
