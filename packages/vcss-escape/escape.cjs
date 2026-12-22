"use strict";

// Only ASCII code units need escaping. Null entries mark characters we
// can leave inside a slice, including digits outside the leading position.
const ascii = Array.from({ length: 128 }, (_, n) => {
  if (n === 0) return "\uFFFD";
  if (n <= 31 || n === 127) return "\\" + n.toString(16) + " ";
  const ch = String.fromCharCode(n);
  return /[a-zA-Z0-9_-]/.test(ch) ? null : "\\" + ch;
});

function escapeIdentifier(value) {
  if (!arguments.length) throw new TypeError("CSS.escape requires an argument");
  const text = String(value);
  if (text === "-") return "\\-";
  let from = 0,
    output = "";
  const start = text.charCodeAt(0) === 45 ? 1 : 0;
  const first = text.charCodeAt(start);
  if (first >= 48 && first <= 57) {
    output = (start ? "-" : "") + "\\3" + text[start] + " ";
    from = start + 1;
  }
  for (let i = from; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 128 || ascii[code] === null) continue;
    output += text.slice(from, i) + ascii[code];
    from = i + 1;
  }
  return from === 0 ? text : output + text.slice(from);
}
module.exports = escapeIdentifier;
