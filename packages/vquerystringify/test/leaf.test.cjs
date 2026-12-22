const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vquerystringify");
test("plain, malformed and inherited keys", () => {
  a.deepEqual(
    v.parse("?q=%CE%B1+z&q=2&bad=%ZZ&other&__proto__=x&constructor=1"),
    { q: "α z", other: "" },
  );
  const obj = Object.create({ no: 2 });
  obj.x = null;
  obj.z = "\ud800";
  obj.q = "a b";
  a.equal(v.stringify(obj, true), "?x=&q=a%20b");
  a.equal(v.stringify({}, true), "");
});
