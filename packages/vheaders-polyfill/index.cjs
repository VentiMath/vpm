"use strict";
const { splitCookiesString } = require("vset-cookie-parser");
class Headers extends globalThis.Headers {
  getSetCookie() {
    return splitCookiesString(this.get("set-cookie"));
  }
}
function stringToHeaders(source) {
  const headers = new Headers();
  for (const row of source.split(/\r?\n/)) {
    if (!row) continue;
    const colon = row.indexOf(":");
    if (colon <= 0)
      throw new TypeError("Missing header name or field separator");
    headers.append(row.slice(0, colon), row.slice(colon + 1));
  }
  return headers;
}
module.exports = { Headers, stringToHeaders };
