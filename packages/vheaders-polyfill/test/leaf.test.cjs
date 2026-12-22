const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vheaders-polyfill");
test("colon and case handling", () => {
  const h = v.stringToHeaders("Content-Type:image/png\r\nX-A: a:b\r\nx-a: z");
  a.equal(h.get("content-TYPE"), "image/png");
  a.equal(h.get("x-a"), "a:b, z");
  a.throws(() => v.stringToHeaders("broken"));
  a.throws(() => v.stringToHeaders("x y: z"));
});
test("borrowed method works without the subclass", () => {
  const c = "a=1; Expires=Wed, 21 Oct 2015 07:28:00 GMT";
  a.deepEqual(
    v.Headers.prototype.getSetCookie.call({ get: () => c + ", b=2" }),
    [c, "b=2"],
  );
  a.deepEqual(new v.Headers().getSetCookie(), []);
});
