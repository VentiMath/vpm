"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { Editor, Node, Mark } = require("@tiptap/core");
const { HardBreak } = require("../index.cjs");
const Doc = Node.create({ name: "doc", topNode: true, content: "block+" });
const Body = Node.create({
  name: "paragraph",
  group: "block",
  content: "inline*",
});
const Text = Node.create({ name: "text", group: "inline" });
const Code = Node.create({
  name: "code",
  group: "block",
  content: "text*",
  code: true,
  marks: "",
});
const Locked = Body.extend({ name: "locked", isolating: true });
const Em = Mark.create({ name: "em" });
const Link = Mark.create({ name: "link", keepOnSplit: false });
const create = (t, type = "paragraph", keepMarks = true) => {
  const editor = new Editor({
    element: null,
    extensions: [
      Doc,
      Body,
      Text,
      Code,
      Locked,
      Em,
      Link,
      HardBreak.configure({ keepMarks }),
    ],
    content: {
      type: "doc",
      content: [
        {
          type,
          content: [
            {
              type: "text",
              text: "xy",
              marks:
                type === "paragraph" ? [{ type: "em" }, { type: "link" }] : [],
            },
          ],
        },
      ],
    },
  });
  t.after(() => editor.destroy());
  editor.commands.setTextSelection(2);
  return editor;
};
test("a break is an unmarked inline node that prints one newline", (t) => {
  const e = create(t);
  assert.equal(e.schema.linebreakReplacement, e.schema.nodes.hardBreak);
  assert.equal(e.schema.nodes.hardBreak.spec.selectable, false);
  assert.ok(e.can().setHardBreak());
  assert.equal(e.getText(), "xy");
  assert.ok(e.commands.setHardBreak());
  assert.equal(e.getText(), "x\ny");
  const br = e.state.doc.firstChild.child(1);
  assert.equal(br.type.name, "hardBreak");
  assert.deepEqual(br.marks, []);
  assert.equal(e.state.selection.from, 3);
  assert.deepEqual(
    e.state.storedMarks.map((m) => m.type.name),
    ["em"],
  );
});
test("keepMarks off stops formatting and keeps the selected text replacement local", (t) => {
  const e = create(t, "paragraph", false);
  e.commands.setTextSelection({ from: 1, to: 2 });
  e.commands.setHardBreak();
  e.view.dispatch(e.state.tr.insertText("Z"));
  assert.equal(e.getText(), "\nZy");
  assert.deepEqual(e.state.doc.firstChild.child(1).marks, []);
});
test("an explicit empty mark set takes precedence over preceding text", (t) => {
  const e = create(t);
  e.view.dispatch(e.state.tr.setStoredMarks([]));
  e.commands.setHardBreak();
  assert.equal(e.state.storedMarks, null);
});
test("multiple breaks in a chain follow the updated selection", (t) => {
  const e = create(t);
  assert.ok(e.chain().setHardBreak().setHardBreak().run());
  assert.equal(e.getText(), "x\n\ny");
  assert.deepEqual(
    e.state.storedMarks.map((m) => m.type.name),
    ["em"],
  );
});
test("exit code without changing the literal text", (t) => {
  const e = create(t, "code");
  assert.ok(e.commands.setHardBreak());
  assert.equal(e.state.doc.toString(), 'doc(code("xy"), paragraph)');
  assert.equal(e.state.selection.$from.parent.type.name, "paragraph");
});
test("isolating nodes reject the command without modifying selection or content", (t) => {
  const e = create(t, "locked");
  const state = e.state;
  assert.equal(e.can().setHardBreak(), false);
  assert.equal(e.commands.setHardBreak(), false);
  assert.equal(e.state.doc, state.doc);
  assert.ok(e.state.selection.eq(state.selection));
});
