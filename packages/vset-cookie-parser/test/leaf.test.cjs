const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vset-cookie-parser");
test("folded cookie header with a weekday", () => {
  const s = "a=b; Expires=Wed, 21 Oct 2015 07:28:00 GMT";
  a.deepEqual(v.splitCookiesString(s + ",  other=x=y; SameSite=Lax"), [
    s,
    "other=x=y; SameSite=Lax",
  ]);
  a.deepEqual(v.splitCookiesString("a=b,c,d"), ["a=b,c,d"]);
  a.deepEqual(v.splitCookiesString(null), []);
  const x = ["a=b", "c=d"];
  a.equal(v.splitCookiesString(x), x);
});
