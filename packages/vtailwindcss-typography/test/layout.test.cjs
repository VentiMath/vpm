"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const plugin = require("vtailwindcss-typography");
function styles(gray) {
  let output;
  plugin.handler({
    theme(key) {
      assert.equal(key, "colors.gray");
      return gray;
    },
    addComponents(styles) {
      output = styles;
    },
  });
  return output;
}
test("the plugin exposes the same import in CommonJS and ESM", async () => {
  assert.equal((await import("vtailwindcss-typography")).default, plugin);
  assert.deepEqual(Object.keys(styles()).sort(), [
    ".prose",
    ".prose-invert",
    ".prose-sm",
  ]);
});
test("gray overrides are scoped to a build and every inverted role is defined", () => {
  const first = styles({ 700: "#513", 900: "navy" });
  const prose = first[".prose"];
  assert.equal(prose["--tw-prose-body"], "#513");
  assert.match(prose["--tw-prose-kbd-shadows"], /navy/);
  const roles = Object.entries(first[".prose-invert"]);
  assert.equal(roles.length, 18);
  for (const [role, reference] of roles) {
    assert.ok(prose[role]);
    const key = role.replace("prose-", "prose-invert-");
    assert.equal(reference, "var(" + key + ")");
    assert.ok(prose[key]);
  }
  assert.equal(styles()[".prose"]["--tw-prose-body"], "var(--color-gray-700)");
});
test("descendant rules exclude both the boundary and nested content", () => {
  for (const css of Object.values(styles())) {
    for (const [selector, decls] of Object.entries(css)) {
      if (typeof decls === "string") continue;
      assert.match(
        selector,
        /^:where\(.+\):not\(:where\(\.not-prose, \.not-prose \*\)\)(::(before|after|marker))?$/,
      );
    }
  }
});
test("both type scales use relative sizes, logical indents and valid divider units", () => {
  const css = styles();
  const prose = css[".prose"];
  const small = css[".prose-sm"];
  assert.equal(prose.fontSize, "1rem");
  assert.equal(small.fontSize, "0.875rem");
  const get = (block, selector) =>
    Object.entries(block).find(([key]) =>
      key.startsWith(":where(" + selector + ")"),
    )[1];
  assert.equal(get(prose, "hr").borderTopWidth, "1px");
  assert.equal(get(prose, "ol, ul").paddingInlineStart, "1.625em");
  assert.equal(get(small, "ol, ul").paddingInlineStart, "1.5714286em");
  assert.equal(get(prose, "code").fontWeight, "600");
  assert.equal(get(prose, "code").fontSize, "0.875em");
  assert.doesNotMatch(JSON.stringify(css), /NaN|undefined|Infinity/);
});
