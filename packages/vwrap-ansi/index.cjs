"use strict";
const { wrapAnsi: layout } = require("vfast-wrap-ansi");
const width = require("vstring-width");
const { segments } = require("vstrip-ansi");

// Tab stops belong to the input line, before any inserted soft breaks.
// Buffer visible text until a stop so a style inside a combining sequence
// cannot change its width. Never replace tabs in a hyperlink target.
function expandTabs(input) {
  let row = "",
    out = "";
  for (const [token, command] of segments(input)) {
    if (command) {
      out += token;
      continue;
    }
    let start = 0;
    for (let i = 0; i < token.length; i++) {
      if (token[i] !== "\n" && token[i] !== "\t") continue;
      const part = token.slice(start, i);
      out += part;
      out += token[i] === "\n" ? "\n" : " ".repeat(8 - (width(row + part) % 8));
      row = "";
      start = i + 1;
    }
    const rest = token.slice(start);
    row += rest;
    out += rest;
  }
  return out;
}
function trimEndSpaces(line) {
  let end = line.length;
  while (end && line[end - 1] === " ") end--;
  return line.slice(0, end);
}
function wrapAnsi(input, columns, options) {
  if (typeof input !== "string") throw new TypeError("Expected a string");
  if (input.includes("\t")) input = expandTabs(input);
  if (options?.wordWrap === false) {
    // Full rows take priority over the shared engine's long-word heuristic.
    // Avoid a spurious final row when trailing spaces cross a boundary.
    if (options.trim !== false)
      input = input.includes("\n")
        ? input.split(/\r?\n/).map(trimEndSpaces).join("\n")
        : trimEndSpaces(input);
    return layout(input, columns, { wordWrap: false, trim: options.trim });
  }
  return layout(input, columns, options);
}
module.exports = wrapAnsi;
