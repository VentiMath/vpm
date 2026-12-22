"use strict";
const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-";
function compressToEncodedURIComponent(source) {
  if (source == null) return "";
  // Dictionary entries 0 and 1 introduce literals, and 2 ends the stream.
  const links = new Map(),
    fresh = new Map();
  let next = 3,
    phase = 2,
    word = 0,
    buffer = 0,
    used = 0,
    out = "";
  function send(n, width) {
    while (width--) {
      buffer = buffer * 2 + (n & 1);
      n >>>= 1;
      if (++used === 6) {
        out += alphabet[buffer];
        used = buffer = 0;
      }
    }
  }
  function flush() {
    const width = 32 - Math.clz32(phase);
    if (fresh.has(word)) {
      const unit = fresh.get(word);
      fresh.delete(word);
      const wide = unit > 255;
      send(Number(wide), width);
      send(unit, wide ? 16 : 8);
      phase++;
    } else send(word, width);
    phase++;
  }
  for (let i = 0; i < source.length; i++) {
    const unit = source.charCodeAt(i);
    let literal = links.get(unit);
    if (literal === undefined) {
      literal = next++;
      fresh.set(literal, unit);
      links.set(unit, literal);
    }
    if (!word) {
      word = literal;
      continue;
    }
    const edge = word * 65536 + unit,
      child = links.get(edge);
    if (child !== undefined) {
      word = child;
      continue;
    }
    flush();
    links.set(edge, next++);
    word = literal;
  }
  if (word) flush();
  send(2, 32 - Math.clz32(phase));
  send(0, 6 - used);
  return out;
}
module.exports = { compressToEncodedURIComponent };
