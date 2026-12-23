const test = require("node:test"),
  assert = require("node:assert/strict"),
  { next } = require("vcsstools-css-syntax-patches-for-csstree");
test("ESM and CommonJS use the same fork options", async () => {
  assert.equal(
    (await import("vcsstools-css-syntax-patches-for-csstree")).next,
    next,
  );
  assert.deepEqual(next.atrules, {});
});
test("size and border families extend the host grammar", () => {
  for (const axis of ["width", "height", "block-size", "inline-size"])
    for (const kind of ["", "min-", "max-"])
      assert.equal(next.properties[kind + axis], "| <v-size>");
  for (const key of ["display", "border-color", "text-align"])
    assert.match(next.properties[key], /^\| /);
  assert.match(next.properties["border-block-end-color"], /<v-stripes>/);
});
test("relative channels stay specific to the function", () => {
  assert.match(next.types["v-channel-rgb"], /\br\b/);
  assert.doesNotMatch(next.types["v-channel-rgb"], /\bh\b/);
  assert.match(next.types["v-channel-hsl"], /\bh\b/);
});
