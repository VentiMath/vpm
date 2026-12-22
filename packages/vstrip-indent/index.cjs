"use strict";
const minIndent = require("vmin-indent");

// Reuse narrow margin patterns so ordinary replacements can run entirely
// inside the string engine. Never retain or compile arbitrary input widths.
const margins = Object.create(null);

function stripIndent(text) {
  const width = minIndent(text);
  if (!width) return text;
  if (width <= 32) {
    const prefix = (margins[width] ??= new RegExp(
      "^[ \\t]{" + width + "}",
      "gm",
    ));
    return text.replace(prefix, "");
  }
  // Remove exactly the common margin. A shorter blank line keeps
  // its original whitespace. No replacement may cross a line break.
  return text.replace(/^[ \t]+/gm, (prefix) =>
    prefix.length >= width ? prefix.slice(width) : prefix,
  );
}

function dedent(text) {
  const body = stripIndent(text);
  const content = body.search(/\S/);
  if (content < 0) return "";
  // Find the two line boundaries instead of trimming the text. Keep
  // whitespace on each content line, including last-line trailing spaces.
  const breaks = /[\r\n\u2028\u2029]/;
  let from = content;
  while (from > 0 && !breaks.test(body[from - 1])) from--;
  let to = body.trimEnd().length;
  while (to < body.length && !breaks.test(body[to])) to++;
  return body.slice(from, to);
}
module.exports = stripIndent;
module.exports.dedent = dedent;
