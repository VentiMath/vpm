'use strict';

const token = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$(?![\s\S])/;
const printable = /^[\x20-\x7e]*$(?![\s\S])/;
const latinText = /^[\x20-\x7e\x80-\xff]*$(?![\s\S])/;
const hex = /^[0-9a-f]{2}$/i;

function string(value) {
  if (typeof value !== 'string') throw new TypeError('Expected a string');
  return value;
}

function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Expected an options object');
  }
  return value;
}

function options(value) {
  if (value == null) return { extended: true, multipart: false };
  object(value);
  const extended = value.extended, multipart = value.multipart;
  if ((extended !== undefined && typeof extended !== 'boolean') ||
      (multipart !== undefined && typeof multipart !== 'boolean')) {
    throw new TypeError('Invalid options');
  }
  return { extended: extended !== false, multipart: multipart === true };
}

function trim(value) {
  let first = 0, end = value.length;
  while (first < end && (value.charCodeAt(first) === 32 || value.charCodeAt(first) === 9)) first++;
  while (end > first && (value.charCodeAt(end - 1) === 32 || value.charCodeAt(end - 1) === 9)) end--;
  return first === 0 && end === value.length ? value : value.slice(first, end);
}

function encodeExtended(value) {
  string(value);
  return "UTF-8''" + encodeURIComponent(value).replace(/['()*]/g,
    char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
}

function decodeExtended(value) {
  string(value);
  const first = value.indexOf("'"), second = value.indexOf("'", first + 1);
  if (first < 1 || second < 0) return;
  const charset = value.slice(0, first).toLowerCase(), text = value.slice(second + 1);
  if (charset === 'utf-8' || charset === 'utf8') {
    try { return decodeURIComponent(text); } catch { return; }
  }
  if (charset !== 'iso-8859-1') return;
  let out = '', offset = 0;
  for (let percent = text.indexOf('%'); percent >= 0; percent = text.indexOf('%', offset)) {
    const pair = text.slice(percent + 1, percent + 3);
    if (!hex.test(pair)) return;
    out += text.slice(offset, percent) + String.fromCharCode(Number.parseInt(pair, 16));
    offset = percent + 3;
  }
  return out + text.slice(offset);
}

function parameterName(text) {
  const name = trim(text).toLowerCase();
  // Reuse the common literal keys rather than repeatedly internalizing slices
  // when they are inserted into fresh dictionaries. Custom keys stay generic.
  if (name === 'filename') return 'filename';
  if (name === 'filename*') return 'filename*';
  if (name === 'name') return 'name';
  return name;
}

function slashBefore(header, start, end) {
  const relative = header.slice(start, end).indexOf('\\');
  return relative < 0 ? -1 : start + relative;
}

function parse(header, config) {
  string(header);
  const { extended, multipart } = options(config);
  const first = header.indexOf(';'), parameters = Object.create(null), seen = new Set();
  const result = { type: trim(first < 0 ? header : header.slice(0, first)).toLowerCase(), parameters };
  if (first < 0) return result;
  let offset = first + 1;
  while (offset < header.length) {
    const separator = header.indexOf(';', offset);
    const relative = header.slice(offset, separator < 0 ? header.length : separator).indexOf('=');
    if (relative < 0) {
      if (separator < 0) break;
      offset = separator + 1;
      continue;
    }
    const equals = offset + relative;
    const name = parameterName(header.slice(offset, equals));
    offset = equals + 1;
    while (header[offset] === ' ' || header[offset] === '\t') offset++;
    const isQuoted = header[offset] === '"';
    let value;
    if (isQuoted) {
      // Search and copy whole spans. A quote preceded by a paired backslash is
      // content in normal mode, but closes the field in multipart mode.
      let segment = ++offset, out = '';
      let quote = header.indexOf('"', offset);
      let slash = multipart || quote < 0 ? -1 : slashBefore(header, offset, quote);
      while (quote >= 0 && slash >= 0 && slash < quote) {
        out += header.slice(segment, slash) + header[slash + 1];
        segment = slash + 2;
        if (quote < segment) quote = header.indexOf('"', segment);
        slash = quote < 0 ? -1 : slashBefore(header, segment, quote);
      }
      if (quote < 0) break;
      value = out + header.slice(segment, quote);
      offset = header.indexOf(';', quote + 1);
      if (offset < 0) offset = header.length;
      if (multipart) value = value.replace(/%22|%0d|%0a/gi,
        code => code.toLowerCase() === '%22' ? '"' : code.toLowerCase() === '%0d' ? '\r' : '\n');
    } else {
      const semi = header.indexOf(';', offset), end = semi < 0 ? header.length : semi;
      value = trim(header.slice(offset, end));
      offset = end;
    }
    offset++;
    if (seen.has(name)) continue;
    seen.add(name);
    if (!isQuoted && extended && name.endsWith('*')) {
      const decoded = decodeExtended(value);
      if (decoded !== undefined) { parameters[name.slice(0, -1)] = decoded; continue; }
    }
    if (!Object.hasOwn(parameters, name)) parameters[name] = value;
  }
  return result;
}

function typeName(value) {
  if (typeof value !== 'string' || !token.test(value)) throw new TypeError('Invalid type');
  return value;
}

function quoted(value) { return '"' + value.replace(/["\\]/g, '\\$&') + '"'; }

function field(name, key, value, extended, multipart) {
  if (multipart) return name + '="' + value.replace(/["\r\n]/g,
    char => char === '"' ? '%22' : char === '\r' ? '%0D' : '%0A') + '"';
  if (token.test(value)) return name + '=' + value;
  if (latinText.test(value)) return name + '=' + quoted(value);
  if (key.endsWith('*')) throw new TypeError('Invalid extended parameter value');
  if (!extended) throw new TypeError('Invalid parameter value');
  return name + '*=' + encodeExtended(value);
}

function format(input, config) {
  object(input);
  const { extended, multipart } = options(config), type = typeName(input.type), values = input.parameters;
  if (values == null) return type;
  object(values);
  const keys = Object.keys(values);
  if (keys.length === 1) {
    const name = keys[0];
    if (!token.test(name)) throw new TypeError('Invalid parameter name');
    return type + '; ' + field(name, name.toLowerCase(), string(values[name]), extended, multipart);
  }
  // Capture fields before emission; a getter cannot change a validated value
  // or make an inherited extended parameter override it.
  const entries = [], names = new Set();
  for (const name of keys) {
    if (!token.test(name)) throw new TypeError('Invalid parameter name');
    const key = name.toLowerCase();
    if (names.has(key)) throw new TypeError('duplicate parameter name');
    names.add(key);
    entries.push([name, key, string(values[name])]);
  }
  let header = type;
  for (const [name, key, value] of entries) {
    if (!multipart && !latinText.test(value) && !key.endsWith('*') && extended && names.has(key + '*')) continue;
    header += '; ' + field(name, key, value, extended, multipart);
  }
  return header;
}

function create(filename, config) {
  const opt = config == null ? {} : object(config), requestedType = opt.type, fallback = opt.fallback;
  const type = typeName(requestedType === undefined ? 'attachment' : requestedType);
  if (fallback !== undefined && typeof fallback !== 'boolean' && typeof fallback !== 'string') {
    throw new TypeError('Invalid fallback');
  }
  if (typeof fallback === 'string' && !printable.test(fallback)) {
    throw new TypeError('fallback must be a US-ASCII string');
  }
  if (filename === undefined) return type;
  string(filename);
  const ascii = printable.test(filename), escaped = /%[\da-f]{2}/i.test(filename);
  const replacement = typeof fallback === 'string' ? fallback : fallback === false ? undefined :
    ascii ? filename : filename.replace(/[^\x20-\x7e]/g, '?');
  const different = replacement !== undefined && replacement !== filename;
  let header = type;
  if (different || (ascii && (fallback !== false || !escaped))) {
    const value = different ? replacement : filename;
    header += '; filename=' + (token.test(value) ? value : quoted(value));
  }
  if (!ascii || different || (typeof fallback !== 'string' && escaped)) {
    header += '; filename*=' + encodeExtended(filename);
  }
  return header;
}

exports.parse = parse;
exports.format = format;
exports.create = create;
exports.encodeExtended = encodeExtended;
exports.decodeExtended = decodeExtended;
