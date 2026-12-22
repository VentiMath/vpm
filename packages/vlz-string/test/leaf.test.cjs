const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vlz-string");
test("empty and multi-unit strings", () => {
  for (const [s, code] of [
    [null, ""],
    ["", "Q"],
    ["a", "IZA"],
    ["aa", "IbI"],
    ["abc", "IYIwxkA"],
    ["🔥", "rwblJdo"],
  ])
    a.equal(v.compressToEncodedURIComponent(s), code);
});
test("URL alphabet and repeated markup", () => {
  const text = "<span>π &amp; abc</span>".repeat(2500);
  const code = v.compressToEncodedURIComponent(text);
  a.match(code, /^[a-zA-Z0-9+\-]+$/);
  a.ok(code.length < text.length / 5);
});
