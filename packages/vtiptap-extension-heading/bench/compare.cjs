"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/block-bench.cjs");
const assert = require("node:assert/strict");
measure(
  "heading",
  "heading",
  {
    create: (s) => s.node("heading", { level: 2 }, s.text("Example")),
    validate: (spec) => assert.deepEqual(spec, ["h2", {}, 0]),
    command: ({ setBlockType }, type) => setBlockType(type, { level: 2 }),
  },
  (load, schema) => [
    {
      name: "Check heading rules over 16 typed prefixes",
      make(line) {
        const ext = load(line).default;
        const rules = ext.config.addInputRules.call({
          type: schema(line).nodes.heading,
          options: ext.options,
        });
        const edits = [
          "P",
          "Pr",
          "Pro",
          "Proof",
          "Proof ",
          "Proof #",
          "Proof # ",
          "#",
          "# ",
          "##",
          "## ",
          "###",
          "### ",
          "####",
          "#### ",
          "####### ",
        ];
        return () => {
          let count = 0;
          for (const text of edits)
            for (const rule of rules)
              if (rule.find.test(text)) {
                count++;
                break;
              }
          return count;
        };
      },
      validate: (n) => assert.equal(n, 4),
    },
    {
      name: "Serialize all four menu levels",
      make(line) {
        const s = schema(line),
          t = s.nodes.heading;
        const nodes = [1, 2, 3, 4].map((level) => t.create({ level }));
        return () => nodes.map((n) => t.spec.toDOM(n));
      },
      validate: (specs) =>
        assert.deepEqual(
          specs.map((s) => s[0]),
          ["h1", "h2", "h3", "h4"],
        ),
    },
  ],
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
