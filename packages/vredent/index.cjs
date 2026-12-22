"use strict";
const stripIndent = require("vstrip-indent");
const indentString = require("vindent-string");

// Measure before adding any prefix. Keep blank lines as supplied so
// includeEmptyLines can still act on the final empty line.
function redent(text, count = 0, options) {
  const normalized = stripIndent(text);
  return indentString(normalized, count, options);
}
module.exports = redent;
