"use strict";
const paint = require("vyoctocolors-cjs");
const symbols = require("vinquirer-figures").default;

const defaults = {
  prefix: { idle: paint.blue("?"), done: paint.green(symbols.tick) },
  spinner: { interval: 80, frames: Array.from("⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏", paint.yellow) },
  style: {
    message: paint.bold,
    answer: paint.cyan,
    help: paint.dim,
    highlight: paint.cyan,
    key: (label) => paint.cyan(paint.bold("<" + label + ">")),
    defaultAnswer: (label) => paint.dim("(" + label + ")"),
    error: (message) => paint.red("> " + message),
  },
};
function record(value) {
  if (!value || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}
function overlay(base, changes) {
  const result = { ...base };
  for (const key of Object.keys(changes)) {
    const item = changes[key];
    if (key === "__proto__" || key === "constructor" || key === "prototype")
      continue;
    if (record(item))
      result[key] = overlay(record(result[key]) ? result[key] : {}, item);
    else result[key] = Array.isArray(item) ? item.slice() : item;
  }
  return result;
}
function makeTheme(...sources) {
  const theme = {
    prefix: { ...defaults.prefix },
    style: { ...defaults.style },
    spinner: {
      interval: defaults.spinner.interval,
      frames: defaults.spinner.frames.slice(),
    },
  };
  return sources.reduce(
    (result, next) => (next == null ? result : overlay(result, next)),
    theme,
  );
}
class Separator {
  constructor(label) {
    this.type = "separator";
    this.separator = label || paint.dim(symbols.line.repeat(14));
  }
  static isSeparator(value) {
    return value?.type === "separator";
  }
}
module.exports = { makeTheme, Separator };
