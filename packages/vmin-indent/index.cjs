"use strict";
const whitespace = /\s/;
function minIndent(text) {
  if (typeof text !== "string") throw new TypeError("Expected a string");
  if (!text || !whitespace.test(text[0])) return 0;
  // A participating line has at least one non-whitespace character.
  // Its indent is always shorter than the input.
  let minimum = text.length;
  const mixed = /\r(?!\n)|[\u2028\u2029]/.test(text)
    ? /[\r\n\u2028\u2029]/g
    : null;
  let start = 0;
  while (start < text.length) {
    // No need to inspect any prefix past the best margin so far.
    const limit = Math.min(start + minimum, text.length);
    for (let at = start; at < limit; at++) {
      const code = text.charCodeAt(at);
      if (code === 32 || code === 9) continue;
      if (!whitespace.test(text[at])) {
        if (at === start) return 0;
        minimum = at - start;
      }
      break;
    }
    // LF is sufficient for both Unix and Windows line endings.
    if (mixed) {
      mixed.lastIndex = start;
      if (!mixed.test(text)) break;
      start = mixed.lastIndex;
    } else {
      const end = text.indexOf("\n", start);
      if (end === -1) break;
      start = end + 1;
    }
  }
  return minimum === text.length ? 0 : minimum;
}
module.exports = minIndent;
