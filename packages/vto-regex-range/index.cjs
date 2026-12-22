"use strict";
const numeric = require("vis-number");
const memo = new Map();
function decimal(input) {
  if (
    !numeric(input) ||
    !Number.isSafeInteger(Number(input)) ||
    !/^-?[0-9]+$/.test(String(input))
  )
    throw new TypeError("Expected a safe decimal integer");
  return Number(input);
}
function group(body, multiple, o) {
  if (o.capture) return "(" + body + ")";
  return multiple && o.wrap !== false ? "(?:" + body + ")" : body;
}
function range(start, end, options = {}) {
  const a = decimal(start);
  if (end === undefined || start === end) return String(start);
  const b = decimal(end);
  const low = Math.min(a, b),
    high = Math.max(a, b);
  if (high - low === 1) return group(start + "|" + end, true, options);
  const strict =
    options.strictZeros === undefined
      ? options.relaxZeros === false
      : options.strictZeros;
  const width =
    /^-?0\d/.test(start) || /^-?0\d/.test(end)
      ? Math.max(
          String(start).replace(/^-/, "").length,
          String(end).replace(/^-/, "").length,
        )
      : 0;
  const cacheKey = [
    low,
    high,
    width,
    !!strict,
    !!options.capture,
    options.wrap !== false,
    !!options.shorthand,
  ].join(":");
  const known = memo.get(cacheKey);
  if (known !== undefined) return known;
  const parts = [],
    any = options.shorthand ? "\\d" : "[0-9]";
  function digits(x, y) {
    if (x === y) return String(x);
    if (x === 0 && y === 9) return any;
    return "[" + x + (y - x === 1 ? "" : "-") + y + "]";
  }
  function block(prefix, lower, upper) {
    let shared = 0;
    while (shared < lower.length && lower[shared] === upper[shared]) shared++;
    prefix += lower.slice(0, shared);
    if (shared === lower.length) {
      parts.push(prefix);
      return;
    }
    let first = Number(lower[shared]),
      last = Number(upper[shared]);
    const lo = lower.slice(shared + 1),
      hi = upper.slice(shared + 1),
      n = lo.length;
    // Only the two incomplete boundary buckets need more work.
    if (/[1-9]/.test(lo)) {
      block(prefix + first, lo, "9".repeat(n));
      first++;
    }
    if (/[^9]/.test(hi)) {
      block(prefix + last, "0".repeat(n), hi);
      last--;
    }
    if (first <= last)
      parts.push(
        prefix +
          digits(first, last) +
          (n ? any + (n > 1 ? "{" + n + "}" : "") : ""),
      );
  }
  function magnitude(min, max, sign) {
    const lo = String(min),
      hi = String(max);
    for (let len = lo.length; len <= hi.length; len++) {
      const lower = len === lo.length ? lo : "1" + "0".repeat(len - 1);
      const upper = len === hi.length ? hi : "9".repeat(len);
      const count = width - len;
      const pad =
        count <= 0
          ? ""
          : strict
            ? count === 1
              ? "0"
              : "0{" + count + "}"
            : count === 1
              ? "0?"
              : "0{0," + count + "}";
      block(sign + pad, lower, upper);
    }
  }
  if (low < 0) magnitude(Math.max(1, -high), -low, "-");
  if (high >= 0) magnitude(Math.max(low, 0), high, "");
  const result = group(parts.join("|"), parts.length > 1, options);
  if (width <= 64) {
    if (memo.size === 256) memo.delete(memo.keys().next().value);
    memo.set(cacheKey, result);
  }
  return result;
}
range.clearCache = () => {
  memo.clear();
};
module.exports = range;
