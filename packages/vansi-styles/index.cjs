"use strict";

// The CommonJS value doubles as pretty-format's theme lookup. Only style
// pairs belong in that enumeration. Group access and helpers stay separate.
const styles = {};
const codes = new Map();
const sgr = (code) => "\x1b[" + code + "m";
function group(name) {
  const entries = {};
  Object.defineProperty(styles, name, { value: entries });
  return entries;
}
function pair(entries, name, open, close) {
  styles[name] = entries[name] = { open: sgr(open), close: sgr(close) };
  if (typeof open === "number") codes.set(open, close);
}

const effects = group("modifier");
for (const [name, on, off] of [
  ["reset", 0, 0],
  ["bold", 1, 22],
  ["dim", 2, 22],
  ["italic", 3, 23],
  ["underline", 4, 24],
  ["underlineDouble", "4:2", 24],
  ["underlineCurly", "4:3", 24],
  ["underlineDotted", "4:4", 24],
  ["underlineDashed", "4:5", 24],
  ["overline", 53, 55],
  ["inverse", 7, 27],
  ["hidden", 8, 28],
  ["strikethrough", 9, 29],
])
  pair(effects, name, on, off);

function byte(n) {
  if (!Number.isInteger(n) || n < 0 || n > 255)
    throw new RangeError("Expected a color component from 0 to 255");
  return n;
}
function classic(index) {
  return index < 8 ? 30 + index : 90 + (index - 8);
}
function palette(name, prefix, channel) {
  const table = group(name);
  const ansi = (code) => {
    if (
      !Number.isInteger(code) ||
      !((30 <= code && code <= 37) || (90 <= code && code <= 97))
    )
      throw new RangeError("Expected a standard foreground code");
    return sgr(start(code));
  };
  const start = (code) =>
    channel === 58
      ? "58;5;" + (code < 90 ? code - 30 : code - 82)
      : code + channel - 38;
  const stop = channel + 1;
  const bases = [
    "black",
    "red",
    "green",
    "yellow",
    "blue",
    "magenta",
    "cyan",
    "white",
  ];
  function add(word, index) {
    const key = prefix ? prefix + word[0].toUpperCase() + word.slice(1) : word;
    pair(table, key, start(classic(index)), stop);
  }
  for (let i = 0; i < 16; i++) {
    add(bases[i % 8] + (i >= 8 ? "Bright" : ""), i);
    if (i === 8) {
      add("gray", i);
      add("grey", i);
    }
  }
  table.close = sgr(stop);
  table.ansi = ansi;
  table.ansi256 = (n) => sgr(channel + ";5;" + byte(n));
  table.ansi16m = (r, g, b) =>
    sgr(channel + ";2;" + byte(r) + ";" + byte(g) + ";" + byte(b));
}
palette("color", "", 38);
palette("bgColor", "bg", 48);
palette("underlineColor", "underline", 58);
codes.set(58, 59);

function rgbToAnsi256(r, g, b) {
  byte(r);
  byte(g);
  byte(b);
  if (r === g && g === b) {
    if (r < 8) return 16;
    if (r > 248) return 231;
    return 232 + Math.round((24 * (r - 8)) / 247);
  }
  // The cube has six levels per channel, with blue moving fastest.
  return (
    16 + 36 * Math.round(r / 51) + 6 * Math.round(g / 51) + Math.round(b / 51)
  );
}
function ansi256ToAnsi(index) {
  byte(index);
  if (index < 16) return classic(index);
  if (index >= 232) return index >= 244 ? 37 : 30;
  const pos = index - 16,
    r = Math.floor(pos / 36),
    g = Math.floor(pos / 6) % 6,
    b = pos % 6;
  const bright = r === 5 || g === 5 || b === 5;
  return classic(
    (bright ? 8 : 0) + (r >= 3 ? 1 : 0) + (g >= 3 ? 2 : 0) + (b >= 3 ? 4 : 0),
  );
}
function hexToRgb(value) {
  const match = /[a-f\d]{6}|[a-f\d]{3}/i.exec(value.toString(16));
  if (!match) return [0, 0, 0];
  const bits = Number.parseInt(match[0], 16);
  return match[0].length === 3
    ? [(bits >> 8) * 17, ((bits >> 4) & 15) * 17, (bits & 15) * 17]
    : [bits >> 16, (bits >> 8) & 255, bits & 255];
}
const rgbToAnsi = (r, g, b) => ansi256ToAnsi(rgbToAnsi256(r, g, b));
const hexToAnsi256 = (hex) => rgbToAnsi256(...hexToRgb(hex));
const hexToAnsi = (hex) => ansi256ToAnsi(hexToAnsi256(hex));
for (const [key, value] of Object.entries({
  codes,
  hexToRgb,
  rgbToAnsi256,
  hexToAnsi256,
  ansi256ToAnsi,
  rgbToAnsi,
  hexToAnsi,
})) {
  Object.defineProperty(styles, key, { value });
}
module.exports = styles;
