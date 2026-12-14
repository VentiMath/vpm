'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.
const forwarded = require('vforwarded');
const { IPv4, IPv6 } = require('vipaddr');
const read4 = IPv4.parser;
const read6 = IPv6.parser;

const aliases = new Map([
  ['loopback', ['127.0.0.0/8', '::1/128']],
  ['linklocal', ['169.254.0.0/16', 'fe80::/10']],
  ['uniquelocal', ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', 'fc00::/7']],
]);

function width(suffix, max) {
  if (suffix.length && !/[^0-9]/.test(suffix)) {
    const bits = Number(suffix);
    if (bits <= max) return bits;
  } else if (max === 32 && (suffix.includes('.') || /^0x/i.test(suffix))) {
    const parts = read4(suffix);
    if (parts) {
      const bits = new IPv4(parts).prefixLengthFromSubnetMask();
      if (bits !== null) return bits;
    }
  }
  throw new TypeError('invalid range on address in trust configuration');
}

function ipv4Number(bytes) {
  return bytes[0] * 0x1000000 + (bytes[1] << 16) + (bytes[2] << 8) + bytes[3];
}

function mappedNumber(parts) {
  if (parts[5] !== 0xffff || (parts[0] | parts[1] | parts[2] | parts[3] | parts[4])) return -1;
  return parts[6] * 65536 + parts[7];
}

function interval4(number, bits) {
  const size = 2 ** (32 - bits);
  const start = number - number % size;
  return { start, end: start + size - 1 };
}

function interval6(parts, bits) {
  const start = [], end = [];
  for (let i = 0; i < 8; i++) {
    const n = Math.min(16, Math.max(0, bits - 16 * i));
    const host = 65535 >>> n;
    start.push(parts[i] & ~host);
    end.push(parts[i] | host);
  }
  return { start, end };
}

function addNetwork(rule, four, six) {
  const slash = rule.indexOf('/');
  const host = slash < 0 ? rule : rule.slice(0, slash);
  const v6 = host.includes(':');
  const address = v6 ? read6(host) : read4(host);
  if (address === null) throw new TypeError('invalid IP address in trust configuration');
  const size = v6 ? 128 : 32;
  const bits = slash < 0 ? size : width(rule.slice(slash + 1), size);
  if (!v6) {
    four.push(interval4(ipv4Number(address), bits));
    return;
  }
  const number = mappedNumber(address.parts);
  if (number < 0) {
    six.push(interval6(address.parts, bits));
  } else if (bits >= 96) {
    // Shorter mapped prefixes lack the complete marker and grant no trust.
    four.push(interval4(number, bits - 96));
  }
}

const compare4 = (a, b) => a - b;
function compare6(a, b) {
  for (let i = 0; i < 8; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

// Convert overlapping CIDRs into disjoint, ordered intervals. A lookup can
// discard half the remaining policy after each endpoint comparison.
function lookup(ranges, compare) {
  if (!ranges.length) return null;
  if (ranges.length > 1) {
    ranges.sort((a, b) => compare(a.start, b.start));
    let last = 0;
    for (let i = 1; i < ranges.length; i++) {
      const active = ranges[last], next = ranges[i];
      if (compare(active.end, next.start) < 0) ranges[++last] = next;
      else if (compare(active.end, next.end) < 0) active.end = next.end;
    }
    ranges.length = last + 1;
  }
  if (ranges.length === 1) {
    const { start, end } = ranges[0];
    return value => compare(start, value) <= 0 && compare(value, end) <= 0;
  }
  return value => {
    let lo = 0, hi = ranges.length;
    while (lo < hi) {
      const middle = lo + Math.floor((hi - lo) / 2);
      const range = ranges[middle];
      if (compare(value, range.start) < 0) hi = middle;
      else if (compare(value, range.end) > 0) lo = middle + 1;
      else return true;
    }
    return false;
  };
}

function compile(configuration) {
  if (configuration == null) throw new TypeError('argument is required');
  const four = [], six = [];
  function add(rule) {
    if (typeof rule !== 'string') throw new TypeError('trust entries must be strings');
    const expansion = aliases.get(rule);
    if (expansion) {
      for (let i = 0; i < expansion.length; i++) addNetwork(expansion[i], four, six);
    } else addNetwork(rule, four, six);
  }

  if (typeof configuration === 'string') {
    add(configuration);
  } else {
    if (!Array.isArray(configuration)) throw new TypeError('unsupported trust argument');
    const count = configuration.length;
    if (!Number.isInteger(count) || count < 0 || count > 0xffffffff) throw new TypeError('invalid trust array length');
    for (let i = 0; i < count; i++) {
      if (!Object.hasOwn(configuration, i)) throw new TypeError('trust entries must be own strings');
      add(configuration[i]);
    }
  }

  const contains4 = lookup(four, compare4);
  const contains6 = lookup(six, compare6);
  if (!contains4 && !contains6) return () => false;
  return candidate => {
    if (typeof candidate !== 'string') return false;
    if (candidate.includes(':')) {
      const parsed = read6(candidate);
      if (!parsed) return false;
      const address = mappedNumber(parsed.parts);
      return address < 0
        ? contains6 !== null && contains6(parsed.parts)
        : contains4 !== null && contains4(address);
    }
    if (!contains4) return false;
    const octets = read4(candidate);
    return octets !== null && contains4(ipv4Number(octets));
  };
}

function all(request, policy) {
  if (request == null) throw new TypeError('req argument is required');
  const chain = forwarded(request);
  if (policy == null) return chain;
  const accepts = typeof policy === 'function' ? policy : compile(policy);
  // The next hop is reachable only through a trusted current hop. Leave the
  // first untrusted one in the result and never test the furthest address.
  let reached = 0;
  while (reached + 1 < chain.length && accepts(chain[reached], reached)) reached++;
  if (reached + 1 < chain.length) chain.length = reached + 1;
  return chain;
}

function proxyaddr(request, policy) {
  if (request == null) throw new TypeError('req argument is required');
  if (policy == null) throw new TypeError('trust argument is required');
  const path = all(request, policy);
  return path[path.length - 1];
}

module.exports = proxyaddr;
module.exports.all = all;
module.exports.compile = compile;
Object.freeze(proxyaddr);
