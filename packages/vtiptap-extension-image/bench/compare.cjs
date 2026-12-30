"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "image";
const ctx = stage("current", [name]);
const { Node, getSchema } = ctx.load("@tiptap/core");
const { EditorState } = ctx.load("@tiptap/pm/state");
const kit = ctx.load("@tiptap/starter-kit").default;
const slot = Node.create({ name: "imageUpload", group: "block", atom: true });
function schema(line) {
  return getSchema([kit, slot, ctx.load(line).default]);
}
const attrs = {
  src: "/images/placeholder-image.png",
  alt: "triangle.v2",
  title: "triangle.v2",
};
const cases = [
  {
    name: "Build image editor schema",
    make(line) {
      const ext = ctx.load(line).default;
      return () => getSchema([kit, slot, ext]);
    },
    validate(s) {
      assert.equal(s.nodes.image.spec.draggable, true);
    },
  },
  {
    name: "Replace upload placeholder",
    make(line) {
      const s = schema(line);
      const lead = s.node("paragraph", null, s.text("Sketch")),
        pos = lead.nodeSize;
      const doc = s.node("doc", null, [
        lead,
        s.node("imageUpload"),
        s.node("paragraph", null, s.text("Figure 1")),
      ]);
      const state = EditorState.create({ doc });
      return () =>
        state.tr.replaceWith(
          pos,
          pos + 1,
          s.nodeFromJSON({ type: "image", attrs }),
        ).doc;
    },
    validate(doc) {
      assert.equal(doc.child(1).attrs.alt, attrs.alt);
      assert.equal(doc.textContent, "SketchFigure 1");
    },
  },
  {
    name: "Serialize uploaded image",
    make(line) {
      const type = schema(line).nodes.image,
        img = type.create(attrs);
      return () => type.spec.toDOM(img);
    },
    validate(output) {
      assert.equal(output[0], "img");
      assert.equal(output[1].title, attrs.title);
      assert.equal(output[1].src, attrs.src);
    },
  },
  {
    name: "Check four typed endings",
    make(line) {
      const { inputRegex } = ctx.load(line);
      const text = [
        "Sketch of the triangle",
        "![abc](",
        "![π](/diagram.png)",
        "plot ![x](p.svg 'title')",
      ];
      return () => {
        let count = 0;
        for (const t of text) if (inputRegex.test(t)) count++;
        return count;
      };
    },
    validate(n) {
      assert.equal(n, 2);
    },
  },
];
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup: ctx.close,
  cases,
  files: [
    "index.cjs",
    "index.mjs",
    name + ".cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
