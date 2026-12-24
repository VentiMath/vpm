"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const { candidate, load, ionic } = require("./callers.cjs");
const fixture = createRequire(path.join(__dirname, "wrap/package.json"));
const wrap = candidate("vwrap-ansi");
const modern = fixture("wrap-ansi").default;
const totals = {
  modern: 0,
  legacy: 0,
  ionic: 0,
  cliui: 0,
  inquirer: 0,
  linked: 0,
};
const widths = [8, 12, 19, 32, 47, 80, Infinity];
const common = [
  "copy web assets to ios",
  "android sync --inline",
  "  --deployment   sync native dependencies",
  "Averylongname foo bar",
  "first line\r\nsecond row\n",
  "the quick brown fox jumps over the lazy dog",
  "a    b",
  "",
  "Update \x1b[32mplugins\x1b[39m now",
  "Generate the iOS project",
];
function compare(impl, label, rows, cols, profiles) {
  for (const line of rows)
    for (const size of cols)
      for (const opts of profiles) {
        assert.equal(
          wrap(line, size, opts),
          impl(line, size, opts),
          JSON.stringify({ line, size, opts, label }),
        );
        totals[label]++;
      }
}
const profiles = [];
for (const hard of [false, true])
  for (const trim of [false, true])
    for (const wordWrap of [false, true])
      profiles.push({ hard, trim, wordWrap });
compare(
  modern,
  "modern",
  [
    ...common,
    "e\u0301lan test",
    "A\tB",
    "a\tb\tc",
    "🙂\tb",
    "a中b 两行",
    "👩‍🚀😀b",
    "  a    b   ",
    "a b-cd",
    "abc  defgh",
    "X \x1b[32mgreen one\x1b[39m Y",
  ],
  [2, 3, 4, 5, ...widths],
  profiles,
);
for (const name of ["wrap-ansi-six", "wrap-ansi-seven", "wrap-ansi-eight"]) {
  const ref = fixture(name);
  compare(ref.default ?? ref, "legacy", common, widths, [
    { trim: true },
    { hard: true },
    { hard: true, trim: false },
  ]);
}
const native = require(ionic);
let calls = 0;
function instrument(...args) {
  calls++;
  return wrap(...args);
}
const alternative = load(ionic, { "wrap-ansi": instrument });
for (const line of common)
  for (const width of widths)
    for (const indentation of [0, 2, 4])
      for (const append of ["", " \\"]) {
        const opts = { width, indentation, append };
        assert.equal(
          alternative.wordWrap(line, opts),
          native.wordWrap(line, opts),
        );
        totals.ionic++;
      }
assert.equal(calls, totals.ionic);

function table(ui, width, text) {
  const out = ui({ width, wrap: true });
  out.div(
    { text: "--config", width: 11, padding: [0, 1, 0, 0] },
    { text, width: width - 11 },
  );
  out.div(
    { text: "--help", width: 11 },
    { text: "Show usage and options", width: width - 11 },
  );
  return out.toString();
}
for (const pkg of ["cliui-six", "cliui", "@isaacs/cliui"]) {
  const entry = fixture.resolve(pkg);
  const count = calls;
  const ui = load(entry, {
    "wrap-ansi": instrument,
    "wrap-ansi-cjs": instrument,
  });
  for (const line of common)
    for (const size of [23, 32, 50, 80]) {
      assert.equal(table(ui, size, line), table(fixture(pkg), size, line));
      totals.cliui++;
    }
  assert.ok(calls > count, pkg);
}
// The ESM entry uses the same factory with modern dependencies.
const esmDir = path.dirname(fixture.resolve("@isaacs/cliui"));
const { cliui } = require(path.join(esmDir, "lib/index.js"));
const local = createRequire(path.join(esmDir, "../index.mjs"));
const helpers = {
  stringWidth: local("string-width").default,
  stripAnsi: local("strip-ansi").default,
};
const esmUI = (fn) => (opts) => cliui(opts, { ...helpers, wrap: fn });
const current = esmUI(local("wrap-ansi").default),
  alternate = esmUI(instrument);
for (const line of common)
  for (const size of [23, 32, 50, 80]) {
    assert.equal(table(alternate, size, line), table(current, size, line));
    totals.cliui++;
  }
const utils = path.join(
  path.dirname(fixture.resolve("@inquirer/core")),
  "lib/utils.js",
);
const original = require(utils);
const prompt = load(utils, { "wrap-ansi": instrument });
const before = calls;
for (const line of common)
  for (const width of widths) {
    assert.equal(
      prompt.breakLines(line, width),
      original.breakLines(line, width),
    );
    totals.inquirer++;
  }
assert.ok(calls > before);

// Exercise all four layout helpers in a single consumer.
{
  const combo = load(ionic, {
    "wrap-ansi": wrap,
    "slice-ansi": candidate("vslice-ansi"),
    "strip-ansi": candidate("vstrip-ansi"),
    "string-width": candidate("vstring-width"),
  });
  for (const width of widths)
    for (const text of common) {
      const options = { headers: ["Platform", "Result"] };
      function format(api) {
        return api.columnar(
          [
            [
              "\x1b[33mios\x1b[39m",
              api.wordWrap(text, { width, indentation: 2 }),
            ],
            ["android", "sync"],
            ["開発", "ready"],
          ],
          options,
        );
      }
      assert.equal(format(combo), format(native));
      totals.linked++;
    }
}
console.log(totals);
