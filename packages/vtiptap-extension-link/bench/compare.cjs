"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "link";
const ctx = stage("current", [name]);
const { getSchema } = ctx.load("@tiptap/core"),
  kit = ctx.load("@tiptap/starter-kit").default.configure({ link: false });
const subject = (line) =>
  ctx.load(line).default.configure({ openOnClick: false });
const schema = (ext) => getSchema([kit, ext]);
const url = "https://ventimath.com/contest?a=1#scores";
const text =
  "Check https://ventimath.com then visit www.example.org or ask help@example.org.";
const cases = [
  {
    name: "Build editor schema",
    make(line) {
      const link = subject(line);
      return () => schema(link);
    },
    validate(s) {
      assert.ok(s.marks.link);
    },
  },
  {
    name: "Render popover link",
    make(line) {
      const type = schema(subject(line)).marks.link,
        mark = type.create({ href: url });
      return () => type.spec.toDOM(mark);
    },
    validate(out) {
      assert.equal(out[1].href, url);
      assert.equal(out[1].target, "_blank");
    },
  },
  {
    name: "Check pasted anchor",
    make(line) {
      const link = subject(line),
        [{ getAttrs }] = link.config.parseHTML.call(link);
      const items = [
        url,
        "/contests",
        "#part",
        "javascript:0",
        "mailto:person@example.org",
      ].map((href) => ({
        href,
        getAttribute() {
          return this.href;
        },
      }));
      assert.deepEqual(
        items.map((x) => getAttrs(x)),
        [null, null, null, false, null],
      );
      let n = 0;
      return () => getAttrs(items[(n = (n + 1) % items.length)]);
    },
    validate(v) {
      assert.ok(v === false || v === null);
    },
  },
  {
    name: "Find three links in pasted text",
    make(line) {
      const e = subject(line);
      const [rule] = e.config.addPasteRules.call({
        options: e.options,
        type: schema(e).marks.link,
      });
      return () => rule.find(text);
    },
    validate(hits) {
      assert.deepEqual(
        hits.map((h) => [h.index, h.data.href]),
        [
          [6, "https://ventimath.com"],
          [39, "http://www.example.org"],
          [62, "mailto:help@example.org"],
        ],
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
    "link.cjs",
    "urls.cjs",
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
