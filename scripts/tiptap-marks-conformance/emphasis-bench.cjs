"use strict";
const { stage, source, original, pkg } = require("./host.cjs");
const { run } = require("../bench-process.cjs");
const assert = require("node:assert/strict");
module.exports = async function measure(name, tag, width) {
  require("../check-bun.cjs");
  const { load, close } = stage("current", [name]);
  const { getSchema } = load("@tiptap/core");
  const { EditorState, TextSelection } = load("@tiptap/pm/state");
  const { toggleMark } = load("@tiptap/pm/commands");
  const kit = load("@tiptap/starter-kit").default.configure({ [name]: false });
  const schema = (ext) => getSchema([kit, ext]);
  const fence = "*".repeat(width);
  const samples = [
    "body text",
    "the " + fence + "next step" + fence,
    fence + "     " + fence,
    "π " + fence + "answer" + fence,
  ];
  const pasted = samples[1] + " plus " + samples[3];
  const cases = [
    {
      name: "Register with StarterKit",
      make(line) {
        const mark = load(line).default;
        return () => schema(mark);
      },
      validate(s) {
        assert.ok(s.marks[name]);
      },
    },
    {
      name: "Serialize a toolbar mark",
      make(line) {
        const type = schema(load(line).default).marks[name],
          m = type.create();
        return () => type.spec.toDOM(m);
      },
      validate(value) {
        assert.deepEqual(value, [tag, {}, 0]);
      },
    },
    {
      name: "Scan four typed endings",
      make(line) {
        const rule = load(line).starInputRegex;
        return () => {
          let count = 0;
          for (const text of samples) if (rule.test(text)) count++;
          return count;
        };
      },
      validate(count) {
        assert.equal(count, 2);
      },
    },
    {
      name: "Scan two pasted spans",
      make(line) {
        const rule = load(line).starPasteRegex;
        return () => {
          let chars = 0,
            m;
          while ((m = rule.exec(pasted))) chars += m[2].length;
          return chars;
        };
      },
      validate(chars) {
        assert.equal(chars, 15);
      },
    },
    {
      name: "Toggle a toolbar selection",
      make(line) {
        const s = schema(load(line).default);
        const doc = s.node(
          "doc",
          null,
          s.node("paragraph", null, s.text("proof step")),
        );
        const base = EditorState.create({
          doc,
          selection: TextSelection.create(doc, 1, 6),
        });
        const change = toggleMark(s.marks[name]);
        let result;
        const dispatch = (tr) => {
          result = base.apply(tr);
        };
        return () => {
          change(base, dispatch);
          return result;
        };
      },
      validate(s) {
        assert.equal(s.doc.firstChild.firstChild.marks[0].type.name, name);
        assert.equal(s.doc.firstChild.lastChild.marks.length, 0);
      },
    },
  ];
  const suite = "../../scripts/tiptap-marks-conformance/";
  await run({
    cases,
    root: source(name),
    upstream: original(name),
    vpm: pkg(name),
    cleanup: close,
    files: [
      "index.cjs",
      "index.mjs",
      "mark.cjs",
      "emphasis.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      suite + "emphasis-bench.cjs",
      suite + "host.cjs",
      suite + "current/package-lock.json",
    ],
  });
};
