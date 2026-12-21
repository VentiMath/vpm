"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { props, attrs, defineMarker } = require(
  process.env.STYLEX_ENTRY || "../index.cjs",
);

test("omit empty optional properties and preserve class/variable precedence", () => {
  assert.deepEqual(props(false, null, undefined, {}, [{}]), {});
  const layout = { $$css: "stack", display: "row", gap: "small" };
  const theme = { $$css: "theme", gap: "large" };
  assert.deepEqual(props(layout, [false, theme], { "--scale": 0 }), {
    className: "row large",
    style: { "--scale": 0 },
    "data-style-src": "stack; theme",
  });
  assert.deepEqual(props(layout, { gap: null }, { display: "grid" }), {
    style: { display: "grid" },
    "data-style-src": "stack",
  });
});
test("dynamic props never share mutable output with the next render", () => {
  const variable = { "--color": "blue" };
  const first = props(variable);
  first.style["--color"] = "green";
  assert.deepEqual(props(variable), { style: { "--color": "blue" } });
  variable["--color"] = "red";
  assert.deepEqual(props(variable), { style: { "--color": "red" } });
});
test("attrs preserves custom property case and orders declarations after resets", () => {
  const style = { fontSize: "1rem", WebkitLineClamp: 3, "--scaleX": 1 };
  const label = { $$css: "source", a: "btn" };
  assert.deepEqual(attrs(label, style, { fontSize: "2rem" }), {
    class: "btn",
    style: "-webkit-line-clamp:3;--scaleX:1;font-size:2rem",
    "data-style-src": "source",
  });
  assert.deepEqual(attrs({ width: null }), {});
});
test("uncompiled marker calls fail with setup guidance", () => {
  assert.throws(() => defineMarker(), /compiler/);
});
