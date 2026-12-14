'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.

// Work in the unsigned 32-bit domain. -1 is outside it, including for broadcast.
function digit(code) {
  if (code >= 48 && code <= 57) return code - 48;
  const lower = code | 32;
  return lower >= 97 && lower <= 102 ? lower - 87 : -1;
}

function ipv4(text, decimalOnly = false, start = 0, end = text.length) {
  let packed = 0;
  let remaining = 32;
  while (start < end) {
    let base = 10;
    if (text.charCodeAt(start) === 48 && start + 1 < end && text.charCodeAt(start + 1) !== 46) {
      if (decimalOnly) return -1;
      if ((text.charCodeAt(start + 1) | 32) === 120) {
        base = 16;
        start += 2;
      } else {
        base = 8;
      }
    }
    const digits = start;
    let number = 0;
    while (start < end) {
      const code = text.charCodeAt(start);
      if (code === 46) break;
      const n = digit(code);
      if (n < 0 || n >= base) return -1;
      number = number * base + n;
      if (number > 0xffffffff) return -1;
      start++;
    }
    if (start === digits) return -1;
    if (start === end) {
      // inet_aton assigns all remaining bytes to the last component.
      if (decimalOnly && remaining !== 8) return -1;
      return number <= (0xffffffff >>> (32 - remaining)) ? packed + number : -1;
    }
    if (remaining === 8 || number > 255) return -1;
    remaining -= 8;
    packed += (number << remaining) >>> 0;
    start++;
  }
  return -1;
}

function validZone(zone) {
  return typeof zone === 'string' && zone.length > 0 && !/[^a-zA-Z0-9_.~-]/.test(zone);
}

// Read one side of the compression marker. A dotted suffix occupies two
// groups, and is legal only at the absolute end of the address.
function groups(text, begin, end, addressEnd, output, at) {
  if (begin === end) return at;
  let value = 0, first = begin;
  for (let i = begin; i <= end; i++) {
    const code = i === end ? 58 : text.charCodeAt(i);
    if (code === 58) {
      if (i === first || at === 8) return -1;
      output[at++] = value;
      value = 0;
      first = i + 1;
    } else if (code === 46) {
      if (end !== addressEnd || at > 6) return -1;
      const tail = ipv4(text, true, first, end);
      if (tail < 0) return -1;
      output[at++] = tail >>> 16;
      output[at++] = tail & 65535;
      return at;
    } else {
      const n = digit(code);
      if (n < 0 || i - first >= 4) return -1;
      value = value * 16 + n;
    }
  }
  return at;
}

function ipv6(text) {
  if (typeof text !== 'string' || text.length < 2) return null;
  const percent = text.indexOf('%');
  const end = percent < 0 ? text.length : percent;
  if (end < 2 || end > 45) return null;
  const zoneId = percent < 0 ? undefined : text.slice(percent + 1);
  if (percent >= 0 && !validZone(zoneId)) return null;

  const parts = new Array(8);
  const gap = text.indexOf('::');
  if (gap < 0) {
    if (groups(text, 0, end, end, parts, 0) !== 8) return null;
  } else {
    const left = groups(text, 0, gap, end, parts, 0);
    if (left < 0 || left === 8) return null;
    const used = groups(text, gap + 2, end, end, parts, left);
    if (used < 0 || used >= 8) return null;
    const right = 8 - (used - left);
    parts.copyWithin(right, left, used);
    parts.fill(0, left, right);
  }
  return { parts, zoneId };
}

function cidr(text, limit) {
  if (typeof text !== 'string') return null;
  const slash = text.indexOf('/');
  if (slash <= 0 || slash + 1 === text.length) return null;
  let bits = 0;
  for (let i = slash + 1; i < text.length; i++) {
    const n = text.charCodeAt(i) - 48;
    if (n < 0 || n > 9) return null;
    bits = bits * 10 + n;
    if (bits > limit) return null;
  }
  return { host: text.slice(0, slash), bits };
}

module.exports = { ipv4, ipv6, validZone, cidr };
