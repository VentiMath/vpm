"use strict";

// Treat a run as an ordered list only when every line agrees on the
// numbering system and consecutive values. Never consume a partial paste.
const romans = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
function roman(label) {
  if (
    !/^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/.test(
      label,
    )
  )
    return 0;
  let value = 0;
  for (let i = 0; i < label.length; i++) {
    const n = romans[label[i]];
    value += n < romans[label[i + 1]] ? -n : n;
  }
  return value;
}
function parsePlainTextOrderedListPaste(text) {
  const items = [];
  let start, type;
  for (const line of text.split(/\r\n?|\n/)) {
    if (!line.trim()) continue;
    const part = /^([1-9][0-9]*|[a-z]+|[A-Z]+)[.)]\s+(.+)$/.exec(line.trim());
    if (!part) return null;
    const [, label, body] = part;
    if (!items.length) {
      if (/^\d/.test(label)) type = "1";
      else {
        const kind = roman(label.toUpperCase()) ? "I" : "A";
        type = label === label.toUpperCase() ? kind : kind.toLowerCase();
      }
    }
    let n;
    if (type === "1") n = Number(label);
    else {
      if (
        !/^[a-z]+$/i.test(label) ||
        (type === type.toUpperCase()) !== (label === label.toUpperCase())
      )
        return null;
      const upper = label.toUpperCase();
      if (type.toUpperCase() === "I") n = roman(upper);
      else {
        // Once the first label chooses letters, even C and I are letters.
        // Both positions are one-based, so Z is followed by AA (26 + 1).
        if (upper.length > 2) return null;
        n = upper.charCodeAt(0) - 64;
        if (upper.length === 2) n = n * 26 + upper.charCodeAt(1) - 64;
      }
    }
    if (!Number.isSafeInteger(n) || n < 1) return null;
    start ??= n;
    if (n !== start + items.length) return null;
    items.push({
      type: "listItem",
      content: [{ type: "paragraph", content: [{ type: "text", text: body }] }],
    });
  }
  if (!items.length) return null;
  const attrs = {};
  if (type !== "1") attrs.type = type;
  if (start !== 1) attrs.start = start;
  return { type: "orderedList", attrs, content: items };
}
module.exports = { parsePlainTextOrderedListPaste };
