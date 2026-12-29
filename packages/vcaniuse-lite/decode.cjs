"use strict";
// Can I Use's feature and region formats use different codes over the same
// printable alphabet. Validate each token once, including truncated streams.
const alphabet = Array.from({ length: 95 }, (_, i) =>
  String.fromCharCode(i + 32),
)
  .filter((x) => x !== '"' && x !== "\\")
  .join("");
function invalid() {
  throw new RangeError("Invalid or incomplete Can I Use record");
}
function reader(input) {
  if (typeof input !== "string") invalid();
  let offset = 0;
  function peek() {
    if (offset === input.length) return -1;
    const token = alphabet.indexOf(input[offset]);
    if (token < 0) invalid();
    return token;
  }
  return {
    peek,
    read() {
      const value = peek();
      if (value === -1) invalid();
      offset++;
      return value;
    },
    end() {
      if (offset !== input.length) invalid();
    },
  };
}
function unpackSupport(stream, versions, dictionary) {
  const row = {};
  let used = 0;
  while (used < versions.length) {
    const first = stream.read();
    const label =
      first < 35 ? first : 35 + (first - 35) * alphabet.length + stream.read();
    if (!Object.hasOwn(dictionary, label)) invalid();
    // A missing run length fills the rest of the browser's history.
    let length = 0;
    while (stream.peek() >= 38) {
      length = 55 * length + (stream.read() - 37);
      if (length > versions.length - used) invalid();
    }
    const end = length === 0 ? versions.length : used + length;
    while (used < end) row[versions[used++]] = dictionary[label];
  }
  return row;
}
function feature(record) {
  const { browserCodes, featureLabels, status } = require("./formats.json");
  const [, rows] = require("./global.json");
  if (
    !record ||
    !Object.hasOwn(status, record.B) ||
    typeof record.C !== "string"
  )
    invalid();
  const data = record.A,
    stats = {};
  const shared = typeof data === "string" ? reader(data) : null;
  if (!shared && (!data || typeof data !== "object" || Array.isArray(data)))
    invalid();
  const ids = Object.keys(browserCodes);
  for (const code of shared ? ids : Object.keys(data)) {
    const row = rows[ids.indexOf(code)];
    if (!row) invalid();
    const stream = shared || reader(data[code]);
    stats[row[0]] = unpackSupport(stream, row[5], featureLabels);
    if (!shared) stream.end();
  }
  shared?.end();
  return { status: status[record.B], title: record.C, shown: record.D, stats };
}

function amount(stream) {
  let prefix = 0;
  for (;;) {
    const token = stream.read();
    if (token >= 67) invalid();
    if (token < 45) return prefix * 45 + token;
    prefix = 22 * prefix + token - 45;
    if (prefix > Number.MAX_SAFE_INTEGER / 45) invalid();
  }
}
function region(input) {
  const { regions } = require("./formats.json");
  const stream = reader(input);
  let scale = 10000;
  const usage = {};
  for (const [browser, versions] of regions) {
    const values = {};
    let index = 0;
    while (index < versions.length) {
      const marker = stream.peek();
      if (marker < 67) {
        const raw = amount(stream) * scale;
        if (!Number.isSafeInteger(raw)) invalid();
        values[versions[index++]] = Math.round(raw / 10000) / 100000;
        continue;
      }
      stream.read();
      if (marker === 91) {
        scale = amount(stream) || 10000;
        continue;
      }
      const zero = marker >= 87 && marker <= 90;
      const count =
        marker === 92 ? versions.length - index : marker - (zero ? 85 : 66);
      if (index + count > versions.length) invalid();
      for (let i = 0; i < count; i++)
        values[versions[index++]] = zero ? 0 : null;
    }
    usage[browser] = values;
  }
  stream.end();
  return usage;
}
module.exports = { feature, region };
