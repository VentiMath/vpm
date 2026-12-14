'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.
const scan = require('./lib/parse.js');
const raw = Symbol('validated network words');

function fail(text, family) {
  if (typeof text !== 'string') throw new TypeError('vipaddr: address must be a string');
  throw new RangeError('vipaddr: invalid ' + family + ' address');
}

function lengthOf(input) {
  if (!input || typeof input !== 'object') throw new TypeError('vipaddr: expected address parts');
  return input.length;
}

// Validate components before conversion. Bitwise packing alone would silently
// truncate fractions and accept non-numeric values.
function pack(input, count, width) {
  const words = [];
  const limit = 1 << width;
  let current = 0;
  for (let i = 0; i < count; i++) {
    const n = input[i];
    if (!Number.isInteger(n) || n < 0 || n >= limit) throw new RangeError('vipaddr: invalid address part');
    current = current * limit + n;
    if ((i + 1) % (32 / width) === 0) {
      words.push(current);
      current = 0;
    }
  }
  return words;
}

function octets(n) {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

function hextets(words) {
  const result = new Array(8);
  for (let i = 0; i < 4; i++) {
    result[2 * i] = words[i] >>> 16;
    result[2 * i + 1] = words[i] & 65535;
  }
  return result;
}

function prefix(bits, max) {
  if (!Number.isInteger(bits) || bits < 0 || bits > max) {
    throw new RangeError('vipaddr: prefix must be an integer from 0 to ' + max);
  }
}

// Number of matching high bits in a word is the leading-zero count of its XOR.
function sameNetwork(a, b, bits) {
  for (let i = 0; bits > 0; i++, bits -= 32) {
    if (a[i] !== b[i]) return Math.clz32(a[i] ^ b[i]) >= bits;
  }
  return true;
}

function mask(bits) {
  if (bits <= 0) return 0;
  if (bits >= 32) return 0xffffffff;
  return (0xffffffff << (32 - bits)) >>> 0;
}

function fromWords(words) {
  return words.length === 1 ? new IPv4(words, raw) : new IPv6(words, undefined, raw);
}

function subnetMask(bits, size) {
  prefix(bits, 32 * size);
  const words = new Array(size);
  for (let i = 0; i < size; i++) words[i] = mask(bits - i * 32);
  return fromWords(words);
}

function boundary(tuple, last) {
  const words = networkWords(tuple[0]);
  const result = new Array(words.length);
  for (let i = 0; i < words.length; i++) {
    const keep = mask(tuple[1] - i * 32);
    result[i] = (last ? words[i] | ~keep : words[i] & keep) >>> 0;
  }
  return fromWords(result);
}

function printCIDR() { return this[0].toString() + '/' + this[1]; }

function parseNetwork(text, family) {
  const field = scan.cidr(text, family === IPv4 ? 32 : 128);
  if (!field) fail(text, 'CIDR');
  const pair = [family.parse(field.host), field.bits];
  Object.defineProperty(pair, 'toString', { value: printCIDR });
  return pair;
}

// Both families keep their address in private, unsigned network-order words.
// No method returns a reference to those words, even through a subclass.
let networkWords;
class Address {
  #words;
  constructor(token, words) {
    if (token !== raw) throw new TypeError('vipaddr: use IPv4 or IPv6');
    this.#words = words;
  }
  static { networkWords = address => address.#words; }

  toByteArray() {
    const bytes = [];
    for (let i = 0; i < this.#words.length; i++) {
      const n = this.#words[i];
      bytes.push(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
    }
    return bytes;
  }

  match(other, bits) {
    if (bits === undefined && Array.isArray(other) && other.length === 2) {
      const tuple = other;
      other = tuple[0];
      bits = tuple[1];
    }
    const words = this.#words;
    prefix(bits, words.length * 32);
    const candidate = networkWords(other);
    if (words.length !== candidate.length) throw new TypeError('vipaddr: address families differ');
    return sameNetwork(words, candidate, bits);
  }

  prefixLengthFromSubnetMask() {
    let prefixBits = 0;
    for (let i = 0; i < this.#words.length; i++) {
      const word = this.#words[i];
      const count = Math.clz32(~word);
      if (word !== mask(count) || (word && prefixBits !== 32 * i)) return null;
      prefixBits += count;
    }
    return prefixBits;
  }

  subnetMatch(ranges, fallback) { return subnetMatch(this, ranges, fallback); }
  range() {
    const rules = this.#words.length === 1 ? ranges4 : ranges6;
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (sameNetwork(this.#words, rule.words, rule.bits)) return rule.name;
    }
    return 'unicast';
  }
}

class IPv4 extends Address {
  constructor(parts, token) {
    if (token !== raw) {
      if (lengthOf(parts) !== 4) throw new RangeError('vipaddr: expected four bytes');
      parts = pack(parts, 4, 8);
    }
    super(raw, parts);
  }
  kind() { return 'ipv4'; }
  get octets() { return octets(networkWords(this)[0]); }
  toString() { return this.octets.join('.'); }
  toNormalizedString() { return this.toString(); }
  toJSON() { return { octets: this.octets }; }
  toIPv4MappedAddress() { return new IPv6([0, 0, 65535, networkWords(this)[0]], undefined, raw); }

  static parser(text) {
    if (typeof text !== 'string') return null;
    const n = scan.ipv4(text);
    return n < 0 ? null : octets(n);
  }
  static isValid(text) { return typeof text === 'string' && scan.ipv4(text) >= 0; }
  static isIPv4(text) { return IPv4.isValid(text); }
  static isValidFourPartDecimal(text) { return typeof text === 'string' && scan.ipv4(text, true) >= 0; }
  static isValidCIDR(text) {
    const field = scan.cidr(text, 32);
    return field !== null && IPv4.isValid(field.host);
  }
  static isValidCIDRFourPartDecimal(text) {
    const field = scan.cidr(text, 32);
    return field !== null && IPv4.isValidFourPartDecimal(field.host);
  }
  static parse(text) {
    const n = typeof text === 'string' ? scan.ipv4(text) : -1;
    if (n < 0) fail(text, 'IPv4');
    return new IPv4([n], raw);
  }
  static parseCIDR(text) { return parseNetwork(text, IPv4); }
  static networkAddressFromCIDR(text) { return boundary(IPv4.parseCIDR(text), false); }
  static broadcastAddressFromCIDR(text) { return boundary(IPv4.parseCIDR(text), true); }
  static subnetMaskFromPrefixLength(bits) { return subnetMask(bits, 1); }
}

function format6(address, fixed, compress, zone) {
  const parts = hextets(networkWords(address));
  let best = -1, run = 0, width = 1;
  for (let i = 0; i < 8; i++) {
    const n = parts[i];
    run = n === 0 ? run + 1 : 0;
    if (compress && run > width) {
      width = run;
      best = i + 1 - run;
    }
    const hex = n.toString(16);
    parts[i] = fixed ? hex.padStart(4, '0') : hex;
  }
  const body = best < 0 ? parts.join(':')
    : parts.slice(0, best).join(':') + '::' + parts.slice(best + width).join(':');
  return zone === undefined ? body : body + '%' + zone;
}

function mapped(words) {
  return words[0] === 0 && words[1] === 0 && words[2] === 65535;
}

class IPv6 extends Address {
  #zone;
  constructor(parts, zoneId, token) {
    if (token !== raw) {
      const size = lengthOf(parts);
      if (size !== 8 && size !== 16) throw new RangeError('vipaddr: expected eight groups or sixteen bytes');
      parts = pack(parts, size, 128 / size);
      if (zoneId !== undefined && !scan.validZone(zoneId)) throw new TypeError('vipaddr: invalid zone identifier');
    }
    super(raw, parts);
    this.#zone = zoneId;
  }
  kind() { return 'ipv6'; }
  get parts() { return hextets(networkWords(this)); }
  get zoneId() { return this.#zone; }
  toString() { return format6(this, false, true, this.#zone); }
  toRFC5952String() { return this.toString(); }
  toFixedLengthString() { return format6(this, true, false, this.#zone); }
  toNormalizedString() { return format6(this, false, false, this.#zone); }
  toJSON() {
    const json = { parts: this.parts };
    if (this.#zone !== undefined) json.zoneId = this.#zone;
    return json;
  }
  isIPv4MappedAddress() { return mapped(networkWords(this)); }
  toIPv4Address() {
    const words = networkWords(this);
    if (!mapped(words)) throw new RangeError('vipaddr: address is not IPv4-mapped');
    return new IPv4([words[3]], raw);
  }

  static parser(text) { return scan.ipv6(text); }
  static isValid(text) { return scan.ipv6(text) !== null; }
  static isIPv6(text) { return IPv6.isValid(text); }
  static isValidCIDR(text) {
    const field = scan.cidr(text, 128);
    return field !== null && IPv6.isValid(field.host);
  }
  static parse(text) {
    const parsed = scan.ipv6(text);
    if (!parsed) fail(text, 'IPv6');
    return new IPv6(pack(parsed.parts, 8, 16), parsed.zoneId, raw);
  }
  static parseCIDR(text) { return parseNetwork(text, IPv6); }
  static networkAddressFromCIDR(text) { return boundary(IPv6.parseCIDR(text), false); }
  static broadcastAddressFromCIDR(text) { return boundary(IPv6.parseCIDR(text), true); }
  static subnetMaskFromPrefixLength(bits) { return subnetMask(bits, 4); }
}

function fromByteArray(input) {
  const size = lengthOf(input);
  if (size !== 4 && size !== 16) throw new RangeError('vipaddr: expected four or sixteen bytes');
  return fromWords(pack(input, size, 8));
}

function matchesEntry(words, subnet, bits) {
  const candidate = networkWords(subnet);
  prefix(bits, candidate.length * 32);
  return words.length === candidate.length && sameNetwork(words, candidate, bits);
}

function subnetMatch(address, ranges, fallback) {
  const words = networkWords(address);
  if (!ranges || typeof ranges !== 'object') throw new TypeError('vipaddr: expected a range table');
  for (const key of Object.keys(ranges)) {
    const entry = ranges[key];
    if (!Array.isArray(entry)) throw new TypeError('vipaddr: expected CIDR entries');
    const size = entry.length;
    if (size === 0) continue;
    const first = entry[0];
    if (!Array.isArray(first)) {
      if (size !== 2) throw new TypeError('vipaddr: expected a CIDR pair');
      if (matchesEntry(words, first, entry[1])) return key;
    } else {
      for (let i = 0; i < size; i++) {
        const pair = i === 0 ? first : entry[i];
        if (!Array.isArray(pair) || pair.length !== 2) throw new TypeError('vipaddr: expected a CIDR pair');
        if (matchesEntry(words, pair[0], pair[1])) return key;
      }
    }
  }
  return fallback ?? 'unicast';
}

// Preserve public table shapes and the order of overlapping classifications.
function installRanges(family, data) {
  const rules = [];
  const table = Object.create(null);
  for (const name of Object.keys(data)) {
    const item = data[name];
    const make = ([components, bits]) => {
      const address = Object.freeze(new family(components));
      const words = networkWords(address);
      prefix(bits, words.length * 32);
      rules.push({ words, bits, name });
      return Object.freeze([address, bits]);
    };
    table[name] = typeof item[1] === 'number' ? make(item) : Object.freeze(item.map(make));
  }
  Object.defineProperty(family.prototype, 'SpecialRanges', { value: Object.freeze(table), enumerable: true });
  return rules;
}
const ranges = require('./lib/ranges.json');
const ranges4 = installRanges(IPv4, ranges.IPv4);
const ranges6 = installRanges(IPv6, ranges.IPv6);

function familyOf(text) {
  return typeof text === 'string' && text.includes(':') ? IPv6 : IPv4;
}

exports.IPv4 = IPv4;
exports.IPv6 = IPv6;
exports.parse = text => familyOf(text).parse(text);
exports.isValid = text => familyOf(text).isValid(text);
exports.parseCIDR = text => familyOf(text).parseCIDR(text);
exports.isValidCIDR = text => familyOf(text).isValidCIDR(text);
exports.fromByteArray = fromByteArray;
exports.subnetMatch = subnetMatch;
exports.process = text => {
  const address = familyOf(text).parse(text);
  return address instanceof IPv6 && address.isIPv4MappedAddress() ? address.toIPv4Address() : address;
};
Object.freeze(module.exports);
