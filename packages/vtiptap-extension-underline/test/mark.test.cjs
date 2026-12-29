"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Underline, default: mark } = require("../index.cjs");
test("named and default imports refer to one mark in each host", async () => {
  assert.equal(Underline, mark);
  const esm = await import("../index.mjs");
  assert.equal(esm.default, esm.Underline);
  assert.equal(esm.Underline.name, "underline");
});
test("keep simultaneous decorations and ignore substrings", () => {
  const [tag, decoration] = mark.config.parseHTML.call(mark);
  assert.equal(tag.tag, "u");
  assert.equal(decoration.style, "text-decoration");
  assert.equal(decoration.consuming, false);
  for (const input of [
    "underline",
    "underline line-through",
    "solid red UNDERLINE",
    "overline\tunderline\nline-through",
  ])
    assert.deepEqual(decoration.getAttrs(input), {});
  for (const input of [
    "",
    "none",
    "line-through",
    "notunderline",
    "underline-extra",
    "reunderline",
    "underlineX",
    "var(--underline)",
  ])
    assert.equal(decoration.getAttrs(input), false);
});
test("HTML options stay local, overlapping class names coalesce", () => {
  const own = Object.freeze({ class: "first shared", title: "old" });
  const override = Object.freeze({ class: "shared end", title: "new" });
  const configured = mark.configure({ HTMLAttributes: own });
  assert.deepEqual(
    mark.config.renderHTML.call(configured, { HTMLAttributes: override }),
    ["u", { class: "first shared end", title: "new" }, 0],
  );
  assert.deepEqual(mark.options.HTMLAttributes, {});
});
test("renamed marks preserve command results", () => {
  const ext = mark.extend({ name: "emphasis" });
  const api = ext.config.addCommands.call(ext);
  for (const action of ["set", "toggle", "unset"]) {
    const args = [];
    const result = api[action + "Underline"]()({
      commands: {
        [action + "Mark"](...values) {
          args.push(values);
          return false;
        },
      },
    });
    assert.equal(result, false);
    assert.deepEqual(args, [["emphasis"]]);
  }
});
test("both shortcut spellings toggle once and report refusals", () => {
  let count = 0;
  const keys = mark.config.addKeyboardShortcuts.call({
    editor: {
      commands: {
        toggleUnderline() {
          count++;
          return false;
        },
      },
    },
  });
  assert.equal(keys["Mod-u"](), false);
  assert.equal(keys["Mod-U"](), false);
  assert.equal(count, 2);
});
