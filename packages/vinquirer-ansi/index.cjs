"use strict";

const csi = "\x1b[";
const cursorLeft = csi + "G";
const cursorHide = csi + "?25l";
const cursorShow = csi + "?25h";

function movement(rows, direction) {
  if (!Number.isSafeInteger(rows))
    throw new RangeError("Expected a whole row count");
  // Wrapping can leave a negative difference between the prompt and cursor rows.
  return rows > 0 ? csi + rows + direction : "";
}

function cursorUp(rows = 1) {
  return movement(rows, "A");
}
function cursorDown(rows = 1) {
  return movement(rows, "B");
}

function position(value) {
  if (
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value === Number.MAX_SAFE_INTEGER
  )
    throw new RangeError("Expected a zero-based terminal position");
  return value + 1;
}

function cursorTo(column, row) {
  const x = position(column);
  return row === undefined
    ? csi + x + "G"
    : csi + position(row) + ";" + x + "H";
}

// Each additional row needs one upward move. End on the topmost row
// at column zero, including when the previous prompt was a single line.
const clear = csi + "2K";
const another = cursorUp() + clear;
const short = [""];
for (let count = 1; count <= 16; count++) {
  short.push(clear + another.repeat(count - 1) + cursorLeft);
}
function eraseLines(lines) {
  if (!Number.isSafeInteger(lines) || lines > 1_000_000)
    throw new RangeError("Expected at most 1000000 whole lines");
  if (lines <= 0) return "";
  return short[lines] ?? clear + another.repeat(lines - 1) + cursorLeft;
}

module.exports = {
  cursorLeft,
  cursorHide,
  cursorShow,
  cursorUp,
  cursorDown,
  cursorTo,
  eraseLines,
};
