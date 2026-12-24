"use strict";
const a = require("node:assert/strict");
const { withStack, open, input } = require("./fixture.cjs");
const pkg = "fast-string-truncated-width";
withStack([pkg], async ({ load, screens }) => {
  const base = (await open(require, pkg)).default,
    own = load(pkg);
  const probe = "\x1b[1mA\x1b[0mXYZ",
    one = { limit: 1, ellipsis: "…" };
  a.equal(base(probe, one).index, -Infinity);
  a.equal(own(probe, one).index, 4);
  a.equal(base("x界!", { limit: 2 }).width, 2);
  a.equal(own("x界!", { limit: 2 }).width, 1);
  let measures = 0,
    wraps = 0,
    limits = 0;
  const original = (await open(require, "fast-string-width")).default,
    candidate = (await open(load, "fast-string-width")).default;
  for (const left of input)
    for (const right of input)
      for (const widths of [
        {},
        {
          controlWidth: 2,
          emojiWidth: 4,
          regularWidth: 3,
          tabWidth: 1,
          wideWidth: 5,
        },
        { tabWidth: 0, emojiWidth: 1, wideWidth: 1 },
      ]) {
        const text = left + " / " + right;
        a.equal(
          candidate(text, widths),
          original(text, widths),
          JSON.stringify([text, widths]),
        );
        measures++;
      }
  for (const text of ["", "Astryx", "Install components?", "A".repeat(128)])
    for (let limit = 0; limit < 48; limit++)
      for (const ellipsis of ["", "…", "..."]) {
        a.deepEqual(
          own(text, { limit, ellipsis }),
          base(text, { limit, ellipsis }),
        );
        limits++;
      }
  const wrap = (await open(require, "fast-wrap-ansi")).wrapAnsi,
    wrapped = (await open(load, "fast-wrap-ansi")).wrapAnsi;
  for (const label of input)
    for (const width of [12, 24, 42, 80])
      for (const hard of [true, false]) {
        const text = "Install " + label + " for this project? " + label;
        a.equal(wrapped(text, width, { hard }), wrap(text, width, { hard }));
        wraps++;
      }
  await screens([26, 42, 80]);
  console.log(
    measures,
    "widths,",
    limits,
    "ASCII limits,",
    wraps,
    "wraps and 3 interactive Clack screens match. Two corrected prefix cases verified.",
  );
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
