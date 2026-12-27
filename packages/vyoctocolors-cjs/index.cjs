"use strict";

const { WriteStream } = require("node:tty");
const enabled = WriteStream.prototype.hasColors();
const plain = (text) => text;
const sgr = (code) => "\x1b[" + code + "m";

function style(name, start, end) {
  if (!enabled) {
    exports[name] = plain;
    return;
  }
  const open = sgr(start),
    close = sgr(end);
  // Bold and dim can coexist. Reset both before resuming just the outer
  // intensity. Colors instead replace the active color directly.
  const resume = end === 22 ? close + open : open;
  exports[name] = (value) => {
    const text = typeof value === "string" ? value : String(value);
    const at = text.indexOf(close);
    if (at === -1) return open + text + close;
    // One styled token in a prompt is common. Reuse the located boundary
    // instead of searching the whole string again for the same close.
    const after = at + close.length;
    if (text.indexOf(close, after) === -1)
      return open + text.slice(0, at) + resume + text.slice(after) + close;
    return open + text.replaceAll(close, resume) + close;
  };
}

style("reset", 0, 0);
style("bold", 1, 22);
style("dim", 2, 22);
style("italic", 3, 23);
style("underline", 4, 24);
style("overline", 53, 55);
style("inverse", 7, 27);
style("hidden", 8, 28);
style("strikethrough", 9, 29);

// SGR defines corresponding foreground/background ranges ten codes apart.
// Bright black is exposed as gray.
const hues = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
];
for (let i = 0; i < 16; i++) {
  const hue = hues[i % 8];
  const name = i === 8 ? "gray" : i > 8 ? hue + "Bright" : hue;
  const foreground = i < 8 ? 30 + i : 90 + i - 8;
  style(name, foreground, 39);
  style("bg" + name[0].toUpperCase() + name.slice(1), foreground + 10, 49);
}
