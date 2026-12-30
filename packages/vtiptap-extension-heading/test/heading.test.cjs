"use strict";
const assert = require("node:assert/strict"),
  test = require("node:test");
const { Heading } = require("../index.cjs");
const { Node, Mark, getSchema } = require("@tiptap/core");
function schema(ext) {
  return getSchema([
    Node.create({ name: "doc", topNode: true, content: "block+" }),
    Node.create({ name: "paragraph", content: "inline*", group: "block" }),
    Node.create({ name: "text", group: "inline" }),
    Mark.create({ name: "italic" }),
    ext,
  ]);
}
test("every subset matches only the enabled levels regardless of order", () => {
  for (let mask = 1; mask < 64; mask++) {
    const levels = [4, 1, 5, 3, 2, 6].filter((n) => mask & (1 << (n - 1)));
    const ext = Heading.configure({ levels }),
      type = schema(ext).nodes.heading;
    const context = {
      name: type.name,
      type,
      options: ext.options,
      editor: { commands: { toggleHeading: (a) => a.level } },
    };
    const [rule] = ext.config.addInputRules.call(context);
    const keys = ext.config.addKeyboardShortcuts.call(context);
    const api = ext.config.addCommands.call(context);
    const commands = {
      setNode: (_, a) => a.level,
      toggleNode: (_n, _p, a) => a.level,
    };
    for (let level = 0; level <= 7; level++) {
      const expected = levels.includes(level) ? level : false;
      const match = rule.find.exec("#".repeat(level) + " ");
      assert.equal(match ? match[1].length : false, expected);
      assert.equal(keys["Mod-Alt-" + level]?.() ?? false, expected);
      for (const f of Object.values(api))
        assert.equal(f({ level })({ commands }), expected);
    }
  }
});
test("HTML and JSON preserve rich content and the level without a level attribute", () => {
  const s = schema(
    Heading.configure({ HTMLAttributes: { class: "section", lang: "es" } }),
  );
  const h = s.nodes.heading;
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const n = h.createChecked({ level }, s.text("π 🙂", [s.mark("italic")]));
    const restored = s.nodeFromJSON(n.toJSON());
    restored.check();
    assert.ok(n.eq(restored));
    assert.deepEqual(h.spec.toDOM(restored), [
      "h" + level,
      { class: "section", lang: "es" },
      0,
    ]);
  }
});
test("an unavailable level cannot become a custom tag", () => {
  const h = schema(Heading.configure({ levels: [4, 2, 4] })).nodes.heading;
  assert.deepEqual(
    h.spec.parseDOM.map((r) => r.tag),
    ["h4", "h2"],
  );
  assert.equal(h.create().attrs.level, 4);
  for (const level of [0, 1, 7, "2", null, "script"])
    assert.equal(h.spec.toDOM(h.create({ level }))[0], "h4");
});
test("invalid options fail at schema creation and cannot expand a typing pattern", () => {
  for (const levels of [[], [7], ["1"], [2.1], [0, 2], [Infinity]])
    assert.throws(() => schema(Heading.configure({ levels })), RangeError);
});
test("mid-paragraph hashes, long runs and partial input stay literal", () => {
  const [rule] = Heading.config.addInputRules.call({
    type: schema(Heading).nodes.heading,
    options: Heading.options,
  });
  for (const bad of [
    "text # ",
    " ## ",
    "#",
    "##  ",
    "# a",
    "#".repeat(65536) + " ",
  ])
    assert.equal(rule.find.test(bad), false);
});
