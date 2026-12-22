"use strict";
function decode(s) {
  return decodeURIComponent(s.includes("+") ? s.replaceAll("+", " ") : s);
}
function parse(query) {
  const out = {};
  for (const part of query.split("&")) {
    const start = part.search(/[^?&#=]/);
    if (start < 0) continue;
    const end = part.indexOf("=", start);
    const keyEnd = part
      .slice(start, end < 0 ? part.length : end)
      .search(/[?#]/);
    const stop = keyEnd < 0 ? (end < 0 ? part.length : end) : start + keyEnd;
    try {
      const key = decode(part.slice(start, stop));
      if (key in out) continue;
      out[key] = decode(part.slice(stop + Number(part[stop] === "=")));
    } catch (e) {
      if (!(e instanceof URIError)) throw e;
    }
  }
  return out;
}
function stringify(obj, prefix = "") {
  const pairs = [];
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    try {
      const field = value == null || Number.isNaN(value) ? "" : value;
      pairs.push(encodeURIComponent(key) + "=" + encodeURIComponent(field));
    } catch (e) {
      if (!(e instanceof URIError)) throw e;
    }
  }
  if (!pairs.length) return "";
  return (
    (typeof prefix === "string" ? prefix : prefix ? "?" : "") + pairs.join("&")
  );
}
module.exports = { parse, stringify };
