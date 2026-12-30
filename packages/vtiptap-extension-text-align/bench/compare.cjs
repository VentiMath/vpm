"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "text-align";
const ctx = stage("current", [name]);
const { getSchema, commands } = ctx.load("@tiptap/core");
const kit = ctx.load("@tiptap/starter-kit").default;
const { EditorState, TextSelection } = ctx.load("@tiptap/pm/state");
const subject = (line) =>
  ctx.load(line).default.configure({ types: ["heading", "paragraph"] });
const schema = (ext) => getSchema([kit, ext]);
const cases = [
  {
    name: "Build editor schema",
    make(line) {
      const ext = subject(line);
      return () => schema(ext);
    },
    validate(s) {
      assert.equal(s.nodes.heading.defaultAttrs.textAlign, null);
    },
  },
  {
    name: "Read pasted alignment",
    make(line) {
      const ext = subject(line);
      const { parseHTML } =
        ext.config.addGlobalAttributes.call(ext)[0].attributes.textAlign;
      const inputs = ["", "right", "center", "justify", "left", "invalid"].map(
        (textAlign) => ({ style: { textAlign } }),
      );
      let i = 0;
      return () => parseHTML(inputs[(i = (i + 1) % inputs.length)]);
    },
    validate(x) {
      assert([null, "left", "right", "center", "justify"].includes(x));
    },
  },
  {
    name: "Serialize aligned heading",
    make(line) {
      const t = schema(subject(line)).nodes.heading,
        n = t.create({ level: 2, textAlign: "center" });
      return () => t.spec.toDOM(n);
    },
    validate(row) {
      assert.equal(row[1].style, "text-align: center");
    },
  },
  {
    name: "Align a heading and paragraph",
    make(line) {
      const ext = subject(line),
        s = schema(ext);
      const doc = s.node("doc", null, [
        s.node("heading", { level: 2 }, s.text("Score")),
        s.node("paragraph", null, s.text("Results")),
      ]);
      const state = EditorState.create({
        doc,
        selection: TextSelection.create(doc, 2, 10),
      });
      const align = ext.config.addCommands.call(ext).setTextAlign("center");
      const dispatch = () => {};
      return () => {
        const tr = state.tr;
        align({
          state,
          tr,
          commands: {
            updateAttributes: (type, attrs) =>
              commands.updateAttributes(type, attrs)({ state, tr, dispatch }),
          },
        });
        return tr.doc;
      };
    },
    validate(doc) {
      assert.deepEqual(
        doc.content.content.map((n) => n.attrs.textAlign),
        ["center", "center"],
      );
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
    "alignment.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
