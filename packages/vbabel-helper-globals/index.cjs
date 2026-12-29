"use strict";
const builtins = new Set([
  ...require("./data/builtin-lower.json"),
  ...require("./data/builtin-upper.json"),
]);
let browser;
exports.isBuiltin = (name) => builtins.has(name);
exports.isBrowserUpper = (name) => {
  browser ??= new Set(require("./data/browser-upper.json"));
  return browser.has(name);
};
