const test = require("node:test"),
  assert = require("node:assert/strict");
const { css } = require("vmdn-data");
test("three JSON subpaths and both entry points", async () => {
  const m = await import("vmdn-data");
  assert.equal(m.css, css);
  assert.equal(m.default.css, css);
  for (const key of ["properties", "syntaxes", "atRules"]) {
    const id =
      "vmdn-data/css/" + (key === "atRules" ? "at-rules" : key) + ".json";
    const data = require(id);
    assert.equal(data, css[key]);
    assert.deepEqual(
      (await import(id, { with: { type: "json" } })).default,
      data,
    );
    for (const item of Object.values(data))
      assert.ok(typeof item.syntax === "string" && item.syntax.length > 0);
  }
});
test("calendar layout and font descriptors", () => {
  assert.match(css.properties["grid-template-columns"].syntax, /track-repeat/);
  assert.match(css.syntaxes["track-size"].syntax, /minmax/);
  assert.match(css.atRules["@font-face"].descriptors.src.syntax, /url/);
  for (const axis of ["block", "inline"])
    for (const edge of ["start", "end"]) {
      assert.equal(
        css.properties["padding-" + axis + "-" + edge].syntax,
        css.properties["padding-left"].syntax,
      );
    }
});
test("every function alternative names its actual CSS function", () => {
  for (const [kind, { syntax }] of Object.entries(css.syntaxes))
    if (kind.endsWith("()"))
      assert.ok(syntax.startsWith(kind.slice(0, -1)), kind);
  assert.match(css.syntaxes["named-color"].syntax, /rebeccapurple/);
  assert.doesNotMatch(css.syntaxes["named-color"].syntax, /currentcolor/);
});
