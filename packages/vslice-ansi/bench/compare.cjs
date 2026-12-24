"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/terminal-layout-conformance/",
  upstream = "slice-ansi",
  vpm = "v" + upstream;
const cases = [
  [
    "Ionic fill padding vs 4.0.0",
    [" ".repeat(42), 0, 27],
    " ".repeat(27),
    "slice-ansi-app",
  ],
  [
    "Clip a colored platform name",
    ["\x1b[36mandroid\x1b[39m", 1, 6],
    "\x1b[36mndroi\x1b[39m",
  ],
  [
    "Clip a combined and wide label",
    ["iOS e\u0301 東京 🚀 sync", 4, 10],
    "e\u0301 東京",
  ],
  [
    "Retain an active terminal link",
    ["\x1b]8;;https://example.org\x07release notes\x1b]8;;\x07", 8, 13],
    "\x1b]8;;https://example.org\x07notes\x1b]8;;\x07",
  ],
].map(([name, args, expected, control]) => ({
  name,
  make(line) {
    const library =
      line === upstream
        ? require(
            path.resolve(root, fixture, "node_modules", control ?? upstream),
          )
        : require(root);
    const implementation = library.default ?? library;
    const [input, start, end] = args;
    return () => implementation(input, start, end);
  },
  validate(result) {
    assert.equal(result, expected);
  },
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      "../vstrip-ansi/index.cjs",
      "../vstring-width/index.cjs",
      "../vansi-styles/index.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
