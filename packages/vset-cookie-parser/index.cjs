"use strict";
function splitCookiesString(header) {
  if (Array.isArray(header)) return header;
  if (typeof header !== "string" || !header) return [];
  const cookies = [];
  let first = 0;
  for (
    let pos = header.indexOf(",");
    pos !== -1;
    pos = header.indexOf(",", pos + 1)
  ) {
    let start = pos + 1;
    while (start < header.length && /\s/.test(header[start])) start++;
    for (let i = start; i < header.length; i++) {
      const c = header.charCodeAt(i);
      if (c === 44 || c === 59) break;
      if (c === 61) {
        cookies.push(header.slice(first, pos));
        first = start;
        break;
      }
    }
  }
  cookies.push(header.slice(first));
  return cookies;
}
module.exports = { splitCookiesString };
