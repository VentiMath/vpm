"use strict";
// Data derived from Unicode 18.0.0. See UNICODE-LICENSE.txt and tools/unicode.cjs.
const boundaries = Uint32Array.from(require("./classes.json"));
const latin = new Uint8Array(256);
for (let i = 0; i < boundaries.length && boundaries[i] >>> 3 < 256; i++)
  latin.fill(boundaries[i] & 7, boundaries[i] >>> 3);
function kind(cp) {
  if (cp < 256) return latin[cp];
  let low = 0,
    high = boundaries.length;
  while (high - low > 1) {
    const middle = (low + high) >>> 1;
    if (boundaries[middle] >>> 3 <= cp) low = middle;
    else high = middle;
  }
  return boundaries[low] & 7;
}
// Only a strong character outside an isolate can choose a paragraph's
// base direction. Keep logical indices in UTF-16, including for astral text.
function firstStrong(text, start = 0, limit = text.length) {
  let isolates = 0;
  for (let i = start; i < limit; i++) {
    const cp = text.codePointAt(i);
    if (cp > 0xffff) i++;
    const category = kind(cp);
    if (category === 4) isolates++;
    else if (category === 5) {
      if (isolates) isolates--;
    } else if (category === 3) break;
    else if (!isolates && (category === 1 || category === 2))
      return category - 1;
  }
  return null;
}
function getEmbeddingLevels(text, direction) {
  if (typeof text !== "string") throw new TypeError("Expected a string");
  const fixed = direction === "rtl" ? 1 : direction === "ltr" ? 0 : null;
  const paragraphs = [];
  let start = 0;
  // B delimiters belong to the preceding paragraph. CR and LF each end one.
  for (const m of text.matchAll(/[\n\r\x1C-\x1E\x85\u2029]/g)) {
    paragraphs.push({
      start,
      end: m.index,
      level: fixed ?? firstStrong(text, start, m.index) ?? 0,
    });
    start = m.index + 1;
  }
  if (start < text.length)
    paragraphs.push({
      start,
      end: text.length - 1,
      level: fixed ?? firstStrong(text, start) ?? 0,
    });
  return { paragraphs };
}
const api = Object.freeze({
  getEmbeddingLevels,
  firstStrong: (text) => firstStrong(text),
});
module.exports = function bidiFactory() {
  return api;
};
