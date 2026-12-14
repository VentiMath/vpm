'use strict';

const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
const factors = [1, 1024, 1048576, 1073741824, 1099511627776, 1125899906842624];
const maximum = Number.MAX_SAFE_INTEGER;

function bytes(value, options) {
  if (typeof value === 'number') return format(value, options);
  if (typeof value === 'string') return parse(value);
  return null;
}

function parse(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || Math.abs(value) > maximum) throw new RangeError('byte size must be finite and within the safe numeric range');
    return value;
  }
  if (typeof value !== 'string') throw new TypeError('byte size must be a string or number');
  return parseString(value);
}

function unitIndex(code) {
  switch (code | 32) {
    case 107: return 1; // k
    case 109: return 2; // m
    case 103: return 3; // g
    case 116: return 4; // t
    case 112: return 5; // p
    default: throw new TypeError('invalid byte size');
  }
}

function parseString(value) {
  // Read the whole limit, including the suffix, before checking its range.
  // Integer limits like 100kb need no substrings or regular expression match.
  let pos = 0;
  while (value.charCodeAt(pos) === 32) pos++;
  const sign = value.charCodeAt(pos);
  const negative = sign === 45;
  if (negative || sign === 43) pos++;
  const start = pos;
  let whole = 0;
  while (pos < value.length) {
    const digit = value.charCodeAt(pos) - 48;
    if (digit < 0 || digit > 9) break;
    whole = whole * 10 + digit;
    pos++;
  }
  if (pos === start) throw new TypeError('invalid byte size');

  let from = 0, to = 0;
  if (value.charCodeAt(pos) === 46) {
    from = ++pos;
    while (pos < value.length) {
      const digit = value.charCodeAt(pos) - 48;
      if (digit < 0 || digit > 9) break;
      pos++;
    }
    to = pos;
    if (from === to) throw new TypeError('invalid byte size');
  }
  while (value.charCodeAt(pos) === 32) pos++;
  let index = 0;
  if (pos < value.length) {
    if ((value.charCodeAt(pos) | 32) !== 98) index = unitIndex(value.charCodeAt(pos++));
    if ((value.charCodeAt(pos++) | 32) !== 98) throw new TypeError('invalid byte size');
    while (value.charCodeAt(pos) === 32) pos++;
    if (pos !== value.length) throw new TypeError('invalid byte size');
  }

  let magnitude = whole * factors[index];
  if (from) magnitude += fractionalBytes(value, from, to, index, negative);
  if (!Number.isSafeInteger(magnitude)) throw new RangeError('byte size exceeds the safe integer range');
  return negative ? -magnitude : magnitude;
}

// A byte boundary in a 2^n unit has at most n decimal places. Later
// digits can only change whether rounding a negative size needs one more
// byte. Never convert more than 50 digits, even for very long inputs.
function fractionalBytes(text, from, to, index, negative) {
  const end = Math.min(to, from + index * 10);
  let carry = false;
  if (negative) {
    for (let i = end; i < to; i++) {
      if (text.charCodeAt(i) !== 48) { carry = true; break; }
    }
  }
  if (from === end) return Number(carry);
  const digits = text.slice(from, end);
  const factor = factors[index];
  if (digits.length <= 15) {
    const product = Number(digits) * factor;
    if (Number.isSafeInteger(product)) {
      const divisor = 10 ** digits.length;
      return Math.floor(product / divisor) + Number(carry || (negative && product % divisor !== 0));
    }
  }
  const product = BigInt(digits) * BigInt(factor);
  const divisor = 10n ** BigInt(digits.length);
  return Number(product / divisor) + Number(carry || (negative && product % divisor !== 0n));
}

function own(options, name) {
  return options && Object.hasOwn(options, name) ? options[name] : undefined;
}

function format(value, options) {
  if (!Number.isFinite(value)) return null;
  if (options != null && (typeof options !== 'object' || Array.isArray(options))) throw new TypeError('options must be an object');
  const decimals = own(options, 'decimalPlaces') ?? 2;
  const fixed = own(options, 'fixedDecimals') ?? false;
  const thousands = own(options, 'thousandsSeparator') ?? '';
  const separator = own(options, 'unitSeparator') ?? '';
  let unit = own(options, 'unit') ?? '';
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 100) throw new RangeError('decimalPlaces must be an integer from 0 to 100');
  if (typeof fixed !== 'boolean') throw new TypeError('fixedDecimals must be a boolean');
  if (typeof thousands !== 'string' || typeof separator !== 'string') throw new TypeError('separators must be strings');
  if (typeof unit !== 'string') throw new TypeError('unit must be a string');
  let index;
  if (unit === '') {
    index = factors.length - 1;
    while (index > 0 && Math.abs(value) < factors[index]) index--;
    unit = units[index];
  } else {
    index = units.indexOf(unit.toUpperCase());
    if (index === -1) throw new TypeError('unknown byte unit');
  }
  let result = (value / factors[index]).toFixed(decimals);
  if (!fixed && result.includes('.') && !result.includes('e')) {
    let end = result.length;
    while (result.charCodeAt(end - 1) === 48) end--;
    if (result.charCodeAt(end - 1) === 46) end--;
    result = result.slice(0, end);
  }
  if (thousands && !result.includes('e')) {
    const decimal = result.indexOf('.');
    const end = decimal === -1 ? result.length : decimal;
    const sign = result.charCodeAt(0) === 45 ? 1 : 0;
    let grouped = result.slice(0, sign), position = sign;
    for (let next = sign + ((end - sign) % 3 || 3); next < end; next += 3) {
      grouped += result.slice(position, next) + thousands;
      position = next;
    }
    result = grouped + result.slice(position);
  }
  return result + separator + unit;
}

module.exports = bytes;
module.exports.parse = parse;
module.exports.format = format;
Object.freeze(bytes);
