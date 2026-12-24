"use strict";
const a = require("node:assert/strict");
const { withStack, open, input } = require("./fixture.cjs");

withStack(["fast-string-width"], async ({ load, screens }) => {
  const reference = (await open(require, "fast-string-width")).default;
  const candidate = (await open(load, "fast-string-width")).default;
  const wrap = (await open(require, "fast-wrap-ansi")).wrapAnsi;
  const wrapped = (await open(load, "fast-wrap-ansi")).wrapAnsi;
  const labels = [
    ...input,
    "src/components/inputs/Select",
    "👨‍👩‍👧‍👦",
    "𠀀",
    "🚀 Launch",
    "\x1b]8;;https://example.org/\x1b\\Example\x1b]8;;\x1b\\",
  ];
  const presets = [
    undefined,
    { emojiWidth: 1.5 },
    { tabWidth: 0, wideWidth: 1 },
    {
      regularWidth: 2,
      controlWidth: 1,
      tabWidth: 4,
      emojiWidth: 3,
      wideWidth: 4,
    },
  ];
  let widths = 0,
    wraps = 0;
  for (const a1 of labels)
    for (const b of labels)
      for (const options of presets) {
        const label = a1 + "  " + b;
        a.equal(
          candidate(label, options),
          reference(label, options),
          JSON.stringify([label, options]),
        );
        widths++;
      }
  for (const label of labels)
    for (const columns of [8, 16, 25, 48, 80])
      for (const opts of [
        {},
        { hard: true, trim: false },
        { wordWrap: false },
      ]) {
        const line = "  Select " + label + " from the list";
        a.equal(wrapped(line, columns, opts), wrap(line, columns, opts));
        wraps++;
      }
  await screens([18, 26, 42, 80]);
  console.log(
    widths,
    "label widths,",
    wraps,
    "upstream wraps and 4 interactive Clack screens matched.",
  );
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
