"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  default: entry,
  Image,
  inputRegex,
} = require("vtiptap-extension-image");
const { getSchema, Node } = require("@tiptap/core");
function image(extension = Image) {
  return getSchema([
    Node.create({ name: "doc", topNode: true, content: "block+" }),
    Node.create({ name: "paragraph", group: "block", content: "inline*" }),
    Node.create({ name: "text", group: "inline" }),
    extension,
  ]).nodes[extension.name];
}
test("images preserve the upload result in a draggable block", () => {
  assert.equal(entry, Image);
  const node = image(),
    attrs = Object.freeze({
      src: "/images/placeholder-image.png",
      alt: '4 < 5 "π"',
      title: '4 < 5 "π"',
    });
  const block = node.create(attrs);
  assert(node.isBlock && node.isLeaf && node.spec.draggable);
  assert.equal(node.spec.toDOM(block)[1].alt, attrs.alt);
  assert.deepEqual(node.spec.toDOM(block), [
    "img",
    { ...attrs, width: null, height: null },
  ]);
  const command = Image.config.addCommands.call(Image).setImage(attrs);
  assert.deepEqual(command({ commands: { insertContent: (x) => x } }), {
    type: "image",
    attrs,
  });
});
test("data URL HTML needs explicit opt-in, including spaced or mixed-case schemes", () => {
  const normal = image().spec.parseDOM[0],
    enabled = image(Image.configure({ allowBase64: true })).spec.parseDOM[0];
  const el = (value) => ({ getAttribute: (k) => (k === "src" ? value : null) });
  for (const src of [
    "Data:image/png;base64,abc",
    "   DATA:abc",
    "data:text/plain,xyz",
    "\tdA\nta:abc",
    "\u0000data:,a",
  ]) {
    assert.equal(normal.getAttrs(el(src)), false);
    assert.notEqual(enabled.getAttrs(el(src)), false);
  }
  for (const src of [
    "https://example.org/data:file",
    "/data:image",
    "avatar.png",
    "blob:foo",
  ]) {
    assert.notEqual(normal.getAttrs(el(src)), false);
  }
});
test("a renamed inline node keeps its command name, dimensions and HTML settings", () => {
  const icon = Image.extend({ name: "icon" }).configure({
    inline: true,
    HTMLAttributes: { class: "badge", loading: "lazy" },
  });
  const t = image(icon),
    attrs = { src: "a.png", height: 80, width: 160 };
  assert.equal(t.isInline, true);
  assert.equal(t.isInGroup("inline"), true);
  assert.deepEqual(t.spec.toDOM(t.create(attrs)), [
    "img",
    { ...attrs, alt: null, title: null, class: "badge", loading: "lazy" },
  ]);
  assert.equal(
    icon.config.addCommands.call(icon).setImage(attrs)({
      commands: { insertContent: (x) => x.type },
    }),
    "icon",
  );
  assert.equal(image().isBlock, true);
});
test("a typed image needs a boundary, a source and a completed token", () => {
  const parts = ' ![A & B](/page.png "graph")'.match(inputRegex);
  assert.deepEqual(parts.slice(1), [
    '![A & B](/page.png "graph")',
    "A & B",
    "/page.png",
    "graph",
  ]);
  for (const s of [
    "prefix![a](s)",
    "![a]()",
    "![](a b)",
    "![a](s",
    "![".repeat(8000),
    "![x](s 't\")",
  ])
    assert.equal(inputRegex.test(s), false);
});
