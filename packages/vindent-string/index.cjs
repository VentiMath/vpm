"use strict";

// A multiline anchor also matches inside CRLF. Skip the gap between
// those characters when prefixing blank lines.
const withBlanks = /^(?!(?<=\r)\n)/gm;
const withContent = /^(?=[^\S\r\n\u2028\u2029]*\S)/gm;

function indentString(text, count = 1, options) {
  if (typeof text !== "string")
    throw new TypeError("Expected text to be a string");
  if (typeof count !== "number")
    throw new TypeError("Expected a numeric indent count");
  if (!Number.isSafeInteger(count) || count < 0)
    throw new RangeError("Indent count must be a non-negative safe integer");
  const { indent = " ", includeEmptyLines = false } =
    options === undefined ? {} : options;
  if (typeof indent !== "string")
    throw new TypeError("Expected indent to be a string");
  if (count === 0 || !indent || (!includeEmptyLines && !text)) return text;
  const prefix = count === 1 ? indent : indent.repeat(count);
  const starts = includeEmptyLines ? withBlanks : withContent;
  return text.replace(starts, prefix.includes("$") ? () => prefix : prefix);
}
module.exports = indentString;
