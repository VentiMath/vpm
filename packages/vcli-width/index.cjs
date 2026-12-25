"use strict";
const terminal = require("node:tty");
const valid = (n) => Number.isSafeInteger(n) && n > 0;

// The stream API orders the dimensions as [columns, rows]. The legacy
// module API orders them as [rows, columns]. A size query is authoritative
// even when the terminal is temporarily reporting zero during a resize.
function cliWidth(options) {
  const output = options?.output ?? process.stdout;
  const size = output.getWindowSize;
  if (typeof size === "function") return measure(output, size, 0, options);
  const tty = options?.tty ?? terminal;
  const legacy = tty.getWindowSize;
  if (typeof legacy === "function") return measure(tty, legacy, 1, options);
  const columns = output.columns;
  if (valid(columns)) return columns;
  const raw = process.env.CLI_WIDTH;
  if (raw && /^\s*\+?[0-9]+\s*$/.test(raw)) {
    const configured = Number(raw);
    if (valid(configured)) return configured;
  }
  return fallback(options);
}
function fallback(options) {
  const value = options?.defaultWidth;
  return valid(value) ? value : 0;
}
function measure(device, read, index, options) {
  try {
    const value = read.call(device)?.[index];
    if (valid(value)) return value;
  } catch (error) {
    // Node may lose its terminal between opening the prompt and rendering.
    if (!["ENOTTY", "EBADF", "EIO"].includes(error?.code)) throw error;
  }
  return fallback(options);
}
module.exports = cliWidth;
