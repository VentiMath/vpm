"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { TextAlign, default: entry } = require("vtiptap-extension-text-align");
const options = { types: ["paragraph", "heading"] };
test("the toolbar uses the textAlign attribute on both configured node types", () => {
  assert.equal(entry, TextAlign);
  const ext = entry.configure(options),
    [group] = ext.config.addGlobalAttributes.call(ext);
  assert.deepEqual(group.types, options.types);
  const attr = group.attributes.textAlign;
  for (const textAlign of ["left", "right", "center", "justify"]) {
    assert.equal(attr.parseHTML({ style: { textAlign } }), textAlign);
    assert.deepEqual(attr.renderHTML({ textAlign }), {
      style: "text-align: " + textAlign,
    });
  }
  assert.equal(attr.parseHTML({ style: {} }), null);
  assert.deepEqual(entry.options.types, []);
});
test("untrusted JSON and injected configuration cannot extend an inline style", () => {
  const bad = "right; color: red";
  const ext = entry.configure({
    ...options,
    alignments: ["left", bad],
    defaultAlignment: "left",
  });
  const attr = ext.config.addGlobalAttributes.call(ext)[0].attributes.textAlign;
  for (const textAlign of ["justify", bad, null, ["left"], "constructor"]) {
    assert.equal(attr.parseHTML({ style: { textAlign } }), "left");
    assert.deepEqual(attr.renderHTML({ textAlign }), {});
    assert.equal(
      ext.config.addCommands.call(ext).setTextAlign(textAlign)({}),
      false,
    );
  }
});
test("a successful node edit never skips the second type", () => {
  const e = entry.configure(options);
  const calls = [];
  const commands = {
    updateAttributes(type, attrs) {
      calls.push([type, attrs.textAlign]);
      return type === "paragraph";
    },
    resetAttributes(type, key) {
      calls.push([type, key]);
      return type === "heading";
    },
  };
  const cmd = e.config.addCommands.call(e);
  assert.equal(cmd.setTextAlign("center")({ commands }), true);
  assert.equal(cmd.unsetTextAlign()({ commands }), true);
  assert.deepEqual(calls, [
    ["paragraph", "center"],
    ["heading", "center"],
    ["paragraph", "textAlign"],
    ["heading", "textAlign"],
  ]);
});
