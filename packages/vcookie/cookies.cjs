'use strict';
const token = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$(?![\s\S])/;
const nameChars = /^[\x21-\x3a\x3c\x3e-\x7e]+$(?![\s\S])/;
const valueChars = /^[\x21-\x3a\x3c-\x7e]*$(?![\s\S])/;
const oldValue =
  /^("?)[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*\1$(?![\s\S])/;
const roundtrip =
  /^[\x21\x23\x24\x26-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*$(?![\s\S])/;
const pathChars = /^[\x20-\x3a\x3d-\x7e]*$(?![\s\S])/;
const dateValue = Date.prototype.getTime,
  dateYear = Date.prototype.getUTCFullYear,
  dateString = Date.prototype.toUTCString;
function fail(field, legacy) {
  const message =
    legacy &&
    {
      maxAge: 'maxAge must be a safe integer',
      expires: 'expires must be a valid Date',
      priority: 'invalid priority',
    }[field];
  throw new TypeError(message || 'cookie ' + field + ' is invalid');
}
function text(value) {
  if (typeof value !== 'string') fail('value');
  return value;
}
function record(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError('cookie object is invalid');
  return value;
}
function trim(value) {
  let first = 0,
    end = value.length;
  while (
    first < end &&
    (value.charCodeAt(first) === 32 || value.charCodeAt(first) === 9)
  )
    first++;
  while (
    end > first &&
    (value.charCodeAt(end - 1) === 32 || value.charCodeAt(end - 1) === 9)
  )
    end--;
  return first === 0 && end === value.length ? value : value.slice(first, end);
}
function decoder(value) {
  if (!value.includes('%')) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
function encoder(value) {
  return roundtrip.test(value) ? value : encodeURIComponent(value);
}
function option(config, key, fallback) {
  if (config == null) return fallback;
  record(config);
  const fn = config[key];
  if (fn === undefined) return fallback;
  if (typeof fn !== 'function') fail(key);
  return fn;
}
function decode(value, fn, legacy) {
  let result;
  if (legacy) {
    try {
      result = fn(value);
    } catch {
      result = value;
    }
  } else result = fn(value);
  if (result !== undefined && typeof result !== 'string') fail('decoded value');
  return result;
}
function equalsBefore(header, start, end) {
  // Bound each search to its field. Many bare attributes must not repeatedly
  // scan the remaining header for a distant equals sign.
  const relative = header.slice(start, end).indexOf('=');
  return relative < 0 ? -1 : start + relative;
}
function parseCookies(header, config, legacy) {
  text(header);
  const fn = option(config, 'decode', decoder),
    values = Object.create(null);
  for (let offset = 0; offset < header.length; ) {
    const semi = header.indexOf(';', offset),
      end = semi < 0 ? header.length : semi;
    const equals = equalsBefore(header, offset, end),
      start = offset;
    offset = end + 1;
    if (equals < 0 || equals >= end) continue;
    const name = trim(header.slice(start, equals));
    if (legacy ? Object.hasOwn(values, name) : values[name] !== undefined)
      continue;
    let value = trim(header.slice(equals + 1, end));
    if (legacy && value[0] === '"' && value.at(-1) === '"')
      value = value.slice(1, -1);
    values[name] = decode(value, fn, legacy);
  }
  return values;
}
function parseSetCookie(header, config) {
  text(header);
  const fn = option(config, 'decode', decoder);
  let end = header.indexOf(';');
  if (end < 0) end = header.length;
  const equals = equalsBefore(header, 0, end),
    split = equals >= 0 && equals < end;
  const out = {
    name: split ? trim(header.slice(0, equals)) : '',
    value: decode(trim(header.slice(split ? equals + 1 : 0, end)), fn, false),
  };
  for (let offset = end + 1; offset < header.length; ) {
    const start = offset,
      semi = header.indexOf(';', offset);
    end = semi < 0 ? header.length : semi;
    offset = end + 1;
    const eq = equalsBefore(header, start, end),
      hasValue = eq >= start && eq < end;
    const name = trim(header.slice(start, hasValue ? eq : end)).toLowerCase();
    const value = hasValue ? trim(header.slice(eq + 1, end)) : undefined;
    switch (name) {
      case 'httponly':
        out.httpOnly = true;
        break;
      case 'secure':
        out.secure = true;
        break;
      case 'partitioned':
        out.partitioned = true;
        break;
      case 'domain':
        out.domain = value;
        break;
      case 'path':
        out.path = value;
        break;
      case 'expires':
        if (value !== undefined) {
          const date = new Date(value);
          if (!Number.isNaN(dateValue.call(date))) out.expires = date;
        }
        break;
      case 'max-age':
        if (value !== undefined && /^-?\d+$(?![\s\S])/.test(value)) {
          const number = Number(value);
          if (Number.isSafeInteger(number)) out.maxAge = number;
        }
        break;
      case 'priority':
      case 'samesite':
        if (value !== undefined) {
          const choice = value.toLowerCase();
          if (
            (name === 'priority'
              ? ['low', 'medium', 'high']
              : ['strict', 'lax', 'none']
            ).includes(choice)
          )
            out[name === 'priority' ? 'priority' : 'sameSite'] = choice;
        }
        break;
    }
  }
  return out;
}
function pair(name, value, fn, legacy) {
  if (typeof name !== 'string' || !(legacy ? token : nameChars).test(name))
    fail('name');
  text(value);
  const encoded = fn(value);
  if (
    typeof encoded !== 'string' ||
    !(legacy ? oldValue : valueChars).test(encoded)
  )
    fail('value');
  return name + '=' + encoded;
}
function domainValid(value) {
  if (!value) return false;
  const labels = (value[0] === '.' ? value.slice(1) : value).split('.');
  return labels.every(
    (label) =>
      label.length > 0 &&
      label.length <= 63 &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
  );
}
function attributes(input, header, legacy) {
  // Each property is captured before validation or emission, including Dates:
  // their intrinsic methods cannot be substituted by object accessors.
  const maxAge = input.maxAge,
    domain = input.domain,
    path = input.path,
    expires = input.expires;
  const httpOnly = input.httpOnly,
    secure = input.secure,
    partitioned = input.partitioned,
    priority = input.priority,
    sameSite = input.sameSite;
  if (legacy ? maxAge != null : maxAge !== undefined) {
    let seconds = maxAge;
    if (legacy) {
      seconds = Math.floor(seconds);
    }
    if (!Number.isSafeInteger(seconds)) fail('maxAge', legacy);
    header += '; Max-Age=' + seconds;
  }
  if (legacy ? !!domain : domain !== undefined) {
    const value = legacy ? String(domain) : domain;
    if (typeof value !== 'string' || (value && !domainValid(value))) fail('domain');
    if (value) header += '; Domain=' + value;
  }
  if (legacy ? !!path : path !== undefined) {
    const value = legacy ? String(path) : path;
    if (typeof value !== 'string' || !pathChars.test(value)) fail('path');
    if (value) header += '; Path=' + value;
  }
  if (legacy ? !!expires : expires !== undefined) {
    let time, year;
    try {
      time = dateValue.call(expires);
      year = dateYear.call(expires);
    } catch {
      fail('expires', legacy);
    }
    if (!Number.isFinite(time) || (!legacy && (year < 1601 || year > 9999)))
      fail('expires', legacy);
    header += '; Expires=' + dateString.call(expires);
  }
  if (!legacy) {
    if (httpOnly !== undefined && typeof httpOnly !== 'boolean')
      fail('httpOnly');
    if (secure !== undefined && typeof secure !== 'boolean') fail('secure');
    if (partitioned !== undefined && typeof partitioned !== 'boolean')
      fail('partitioned');
  }
  if (httpOnly) header += '; HttpOnly';
  if (secure) header += '; Secure';
  if (partitioned) header += '; Partitioned';
  if (legacy ? !!priority : priority !== undefined) {
    if (typeof priority !== 'string') fail('priority', legacy);
    const value = priority.toLowerCase();
    if (!['low', 'medium', 'high'].includes(value)) fail('priority', legacy);
    header += '; Priority=' + value[0].toUpperCase() + value.slice(1);
  }
  if (legacy ? !!sameSite : sameSite !== undefined && sameSite !== false) {
    const value =
      sameSite === true
        ? 'strict'
        : typeof sameSite === 'string'
          ? sameSite.toLowerCase()
          : '';
    if (!['strict', 'lax', 'none'].includes(value)) fail('sameSite');
    header += '; SameSite=' + value[0].toUpperCase() + value.slice(1);
  }
  return header;
}
function stringifyCookie(input, config) {
  record(input);
  const fn = option(config, 'encode', encoder),
    parts = [];
  for (const name of Object.keys(input)) {
    const value = input[name];
    if (value !== undefined) parts.push(pair(name, value, fn, false));
  }
  return parts.join('; ');
}
function stringifySetCookie(input, config) {
  record(input);
  const fn = option(config, 'encode', encoder),
    name = input.name,
    value = input.value;
  return attributes(
    input,
    pair(name, value == null ? '' : value, value == null ? identity : fn, false),
    false,
  );
}
function identity(value) { return value; }
function serialize(name, value, config) {
  const options = config == null ? {} : record(config),
    fn = option(options, 'encode', encodeURIComponent);
  return attributes(options, pair(name, value, fn, true), true);
}
exports.parse = (header, config) => parseCookies(header, config, true);
exports.parseCookie = (header, config) => parseCookies(header, config, false);
exports.parseSetCookie = parseSetCookie;
exports.stringifyCookie = stringifyCookie;
exports.stringifySetCookie = stringifySetCookie;
exports.serialize = serialize;
