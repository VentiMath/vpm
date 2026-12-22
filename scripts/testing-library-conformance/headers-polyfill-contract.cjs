"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/adapters/package.json",
  ),
  ref = get("headers-polyfill"),
  v = require(directory("vheaders-polyfill"));
for (const sep of ["\r\n", "\n"])
  for (const field of ["file", "cover", "doc"])
    for (const mime of ["text/plain", "image/png", "application/pdf"]) {
      const source =
        'Content-Disposition: form-data; name="' +
        field +
        '"; filename="doc:1"' +
        sep +
        "Content-Type: " +
        mime +
        sep;
      const a1 = v.stringToHeaders(source),
        a2 = ref.stringToHeaders(source);
      for (const key of ["content-disposition", "Content-Type", "missing"])
        a.equal(a1.get(key), a2.get(key));
    }
for (const fields of [
  [],
  ["theme=dark"],
  ["a=1; Path=/", "b=2"],
  ["a=b; Expires=Wed, 21 Oct 2015 07:28:00 GMT, locale=en"],
]) {
  const h = new Headers();
  for (const value of fields) h.append("Set-Cookie", value);
  a.deepEqual(
    v.Headers.prototype.getSetCookie.call(h),
    ref.Headers.prototype.getSetCookie.call(h),
  );
}
