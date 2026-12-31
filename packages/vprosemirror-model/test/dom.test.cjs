"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  JSDOM,
} = require("../../../scripts/prosemirror-model-conformance/node_modules/jsdom");
const M = require(process.env.VPM_MODEL_ENTRY || "../index.cjs");
test("attribute data cannot become executable DOM specs; text stays literal", () => {
  const window = new JSDOM("").window;
  try {
    const s = new M.Schema({
      nodes: {
        doc: { content: "box+" },
        box: {
          attrs: { label: { default: "" } },
          toDOM: (n) => ["div", n.attrs.label],
        },
        text: {},
      },
    });
    const serializer = M.DOMSerializer.fromSchema(s);
    const safe = serializer.serializeNode(
      s.nodes.box.create({ label: "<script>bad()</script>" }),
      { document: window.document },
    );
    assert.equal(safe.textContent, "<script>bad()</script>");
    assert.equal(safe.querySelector("script"), null);
    assert.throws(
      () =>
        serializer.serializeNode(
          s.nodes.box.create({ label: ["script", "bad()"] }),
          { document: window.document },
        ),
      RangeError,
    );
    assert.throws(
      () => M.DOMSerializer.renderSpec(window.document, ["div", 0, "extra"]),
      RangeError,
    );
    assert.throws(
      () =>
        M.DOMSerializer.renderSpec(window.document, [
          "div",
          ["p", 0],
          ["p", 0],
        ]),
      RangeError,
    );
  } finally {
    window.close();
  }
});

test("DOM source offsets follow collapsed whitespace and trailing trim", () => {
  const window = new JSDOM("<p></p>").window;
  try {
    const s = new M.Schema({
      nodes: {
        doc: { content: "p+" },
        p: { content: "text*", parseDOM: [{ tag: "p" }] },
        text: {},
      },
    });
    const p = window.document.querySelector("p");
    for (const [text, expected] of [
      ["  a b", [1, 1, 1, 2, 3, 4]],
      ["a   b", [1, 2, 3, 3, 3, 4]],
      ["\n a\n b ", [1, 1, 1, 2, 3, 3, 4, 4]],
    ]) {
      p.textContent = text;
      const positions = Array.from(
        { length: text.length + 1 },
        (_, offset) => ({ node: p.firstChild, offset }),
      );
      const doc = M.DOMParser.fromSchema(s).parse(p.parentNode, {
        findPositions: positions,
      });
      assert.equal(doc.textContent, "a b");
      assert.deepEqual(
        positions.map((point) => point.pos),
        expected,
      );
    }
  } finally {
    window.close();
  }
});

test("implicit paragraph before a nested list stays in the same list item", () => {
  const window = new JSDOM("").window;
  try {
    const schema = new M.Schema({
      nodes: {
        doc: { content: "block+" },
        paragraph: {
          group: "block",
          content: "text*",
          parseDOM: [{ tag: "p" }],
        },
        ordered: {
          group: "block",
          content: "item+",
          parseDOM: [{ tag: "ol" }],
        },
        bullet: { group: "block", content: "item+", parseDOM: [{ tag: "ul" }] },
        item: { content: "paragraph block*", parseDOM: [{ tag: "li" }] },
        text: {},
      },
    });
    const parse = M.DOMParser.fromSchema(schema);
    for (const outer of ["ol", "ul"])
      for (const inner of ["ol", "ul"]) {
        const body = window.document.body;
        body.innerHTML =
          "<" +
          outer +
          "><li>A<" +
          inner +
          "><li>B</li></" +
          inner +
          "></li><li>C</li></" +
          outer +
          ">";
        const doc = parse.parse(body);
        doc.check();
        assert.equal(doc.childCount, 1);
        assert.equal(doc.firstChild.childCount, 2);
        const first = doc.firstChild.firstChild;
        assert.equal(first.firstChild.textContent, "A");
        assert.equal(
          first.lastChild.type.name,
          inner === "ul" ? "bullet" : "ordered",
        );
        assert.equal(first.lastChild.textContent, "B");
        assert.equal(doc.firstChild.lastChild.textContent, "C");
        assert.deepEqual(
          parse.parseSlice(body).content.toJSON(),
          doc.content.toJSON(),
        );
      }
  } finally {
    window.close();
  }
});
test("clipboard indentation around comments does not create a phantom list item", () => {
  const window = new JSDOM("").window;
  try {
    const schema = new M.Schema({
      nodes: {
        doc: { content: "block+" },
        p: { group: "block", content: "text*", parseDOM: [{ tag: "p" }] },
        ol: { group: "block", content: "li+", parseDOM: [{ tag: "ol" }] },
        li: { content: "p block*", parseDOM: [{ tag: "li" }] },
        text: {},
      },
    });
    const parser = M.DOMParser.fromSchema(schema),
      body = window.document.body;
    body.innerHTML =
      "<ol> <!-- items --> <li>One<ol>\n <li>Two</li></ol></li></ol>";
    const list = parser.parseSlice(body, { preserveWhitespace: true }).content
      .firstChild;
    assert.equal(list.childCount, 1);
    assert.equal(list.firstChild.firstChild.textContent, "One");
    assert.equal(list.firstChild.lastChild.childCount, 1);
    assert.equal(list.firstChild.lastChild.textContent, "Two");
    assert.equal(
      parser.parseSlice(body, { preserveWhitespace: "full" }).content.firstChild
        .childCount,
      2,
    );
    body.innerHTML = "<p> </p>  <p> B </p>";
    assert.equal(
      parser.parseSlice(body, { preserveWhitespace: true }).toString(),
      '<p(" "), p(" B ")>(1,1)',
    );
  } finally {
    window.close();
  }
});
