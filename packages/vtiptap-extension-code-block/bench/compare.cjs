"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/block-bench.cjs");
const assert = require("node:assert/strict");
measure(
  "code-block",
  "codeBlock",
  {
    create: (s) =>
      s.node("codeBlock", { language: "sh" }, s.text("  bun run test")),
    validate: (spec) =>
      assert.deepEqual(spec, [
        "pre",
        {},
        ["code", { class: "language-sh" }, 0],
      ]),
    command: ({ setBlockType }, type) => setBlockType(type),
  },
  (load) => [
    {
      name: "Read four pasted language class lists",
      make(line) {
        const node = load(line).default;
        const read = node.config.addAttributes.call({ options: node.options })
          .language.parseHTML;
        const blocks = [
          [],
          ["plain"],
          ["language-ts"],
          ["token", "language-c++", "lang"],
        ].map((classList) => ({ firstElementChild: { classList } }));
        return () => [
          read(blocks[0]),
          read(blocks[1]),
          read(blocks[2]),
          read(blocks[3]),
        ];
      },
      validate: (values) => assert.deepEqual(values, [null, null, "ts", "c++"]),
    },
  ],
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
