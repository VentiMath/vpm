"use strict";
const digits = "abcdefghijklmnopqrstuvwxyz0123456789",
  max = 0x7fffffff;
function checked(n) {
  if (n > max) throw new RangeError("Punycode integer overflow");
  return n;
}
function step(k, bias) {
  return Math.min(26, Math.max(1, k - bias));
}
function biasFor(distance, size, first) {
  let d = Math.floor(distance / (first ? 700 : 2));
  d += Math.floor(d / size);
  let offset = 0;
  while (d > 455) {
    offset += 36;
    d = Math.floor(d / 35);
  }
  return offset + Math.floor((36 * d) / (d + 38));
}
function encode(label) {
  const values = Array.from(label, (c) => c.codePointAt(0));
  let text = "";
  const nonAscii = new Set();
  for (const cp of values)
    if (cp < 128) text += String.fromCharCode(cp);
    else nonAscii.add(cp);
  const ascii = text.length;
  if (ascii) text += "-";
  let base = 128,
    distance = 0,
    bias = 72,
    seen = ascii;
  for (const cp of [...nonAscii].sort((a, b) => a - b)) {
    distance = checked(distance + (cp - base) * (seen + 1));
    for (const value of values) {
      if (value < cp) {
        distance = checked(distance + 1);
        continue;
      }
      if (value > cp) continue;
      let q = distance;
      for (let k = 36; ; k += 36) {
        const low = step(k, bias);
        if (q < low) break;
        const span = 36 - low;
        text += digits[low + ((q - low) % span)];
        q = Math.floor((q - low) / span);
      }
      text += digits[q];
      bias = biasFor(distance, seen + 1, seen === ascii);
      seen++;
      distance = 0;
    }
    base = cp + 1;
    distance++;
  }
  return text;
}
function decode(label) {
  const divider = label.lastIndexOf("-"),
    out = [];
  let pos = 0;
  if (divider > 0) {
    for (; pos < divider; pos++) {
      const c = label.charCodeAt(pos);
      if (c > 127) throw new RangeError("Non-basic prefix");
      out.push(label[pos]);
    }
    pos++;
  }
  let point = 128,
    bias = 72,
    index = 0;
  while (pos < label.length) {
    const before = index;
    let factor = 1;
    for (let k = 36; ; k += 36) {
      const raw = label.charCodeAt(pos++);
      const digit =
        raw >= 48 && raw <= 57
          ? raw - 22
          : raw >= 65 && raw <= 90
            ? raw - 65
            : raw >= 97 && raw <= 122
              ? raw - 97
              : -1;
      if (digit < 0) throw new RangeError("Invalid or truncated digit");
      index = checked(index + digit * factor);
      const low = step(k, bias);
      if (digit < low) break;
      factor = checked(factor * (36 - low));
    }
    const count = out.length + 1;
    bias = biasFor(index - before, count, before === 0);
    point += Math.floor(index / count);
    index %= count;
    out.splice(index++, 0, String.fromCodePoint(point));
  }
  return out.join("");
}
module.exports = { encode, decode };
