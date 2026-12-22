const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vpunycode");
test("labels, mixed case digits and astral text", () => {
  a.equal(v.encode("bücher"), "bcher-kva");
  a.equal(v.decode("bcher-KVA"), "bücher");
  for (const s of ["", "abc", "π", "a-a", "🏁中文", "ππéø🍏"])
    a.equal(v.decode(v.encode(s)), s);
});
test("bad prefix, overflow and truncated digits", () => {
  for (const s of ["é-a", "999999999999", "x-!", "z"])
    a.throws(() => v.decode(s), RangeError);
});
