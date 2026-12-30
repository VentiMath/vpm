"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { Node, Mark, getSchema } = require("@tiptap/core");
const { Blockquote, inputRegex } = require("../index.cjs");
const { EditorState, TextSelection } = require("@tiptap/pm/state");
const { lift } = require("@tiptap/pm/commands");
const s = getSchema([
  Node.create({ name: "doc", topNode: true, content: "block+" }),
  Node.create({ name: "text", group: "inline" }),
  Node.create({ name: "paragraph", group: "block", content: "inline*" }),
  Mark.create({ name: "italic" }),
  Blockquote.configure({ HTMLAttributes: { class: "citation", lang: "fr" } }),
]);
const para = (t) => s.node("paragraph", null, s.text(t, [s.mark("italic")]));
const quote = (...content) => s.node("blockquote", null, content);
test("the quote accepts multiple blocks with formatting, never bare text", () => {
  const saved = quote(para("A"), quote(para("π")));
  const n = s.nodeFromJSON(saved.toJSON());
  n.check();
  assert.ok(n.eq(saved));
  assert.deepEqual(n.type.spec.toDOM(n), [
    "blockquote",
    { class: "citation", lang: "fr" },
    0,
  ]);
  assert.equal(n.type.spec.parseDOM[0].tag, "blockquote");
  assert.throws(() => quote(s.text("invalid")));
  assert.throws(() => quote());
});
test("only a complete opener ending with whitespace starts a quote", () => {
  for (const prefix of ["", " ", "\t", "\u00a0"])
    assert.ok(inputRegex.test(prefix + "> "));
  for (const value of [
    ">",
    ">  ",
    "x > ",
    ">> ",
    "x> ",
    "> x",
    " ".repeat(50000) + "x",
  ])
    assert.ok(!inputRegex.test(value));
});
function press(content, from, to = from) {
  const doc = s.node("doc", null, content);
  const editor = {
    state: EditorState.create({
      doc,
      selection: TextSelection.create(doc, from, to),
    }),
    commands: {
      lift(name) {
        assert.equal(name, "blockquote");
        return lift(editor.state, (tr) => {
          editor.state = editor.state.apply(tr);
        });
      },
    },
  };
  const { Backspace } = Blockquote.config.addKeyboardShortcuts.call({
    editor,
    type: s.nodes.blockquote,
  });
  return [Backspace(), editor.state.doc];
}
test("Backspace can split a quotation without merging its paragraphs", () => {
  const a = para("a"),
    b = para("b"),
    c = para("c");
  const [ok, doc] = press(quote(a, b, c), 5);
  assert.ok(ok);
  assert.ok(doc.eq(s.node("doc", null, [quote(a), b, quote(c)])));
});
test("ignore the first child, cursor within text, nested first child and range selections", () => {
  for (const [content, x, y] of [
    [quote(para("a")), 2],
    [quote(para("a"), para("b")), 6],
    [quote(para("a"), quote(para("b"))), 6],
    [quote(para("a"), para("b")), 5, 6],
    [para("a"), 1],
  ]) {
    const [ok, doc] = press(content, x, y);
    assert.equal(ok, false);
    assert.ok(doc.firstChild.eq(content));
  }
});
