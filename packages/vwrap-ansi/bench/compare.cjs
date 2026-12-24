"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/terminal-layout-conformance/wrap/",
  upstream = "wrap-ansi",
  vpm = "v" + upstream;
const cases = [
  [
    "Ionic sync output vs 7.0.0",
    [
      "Copying web assets from dist to ios/App/App/public in 45 ms",
      24,
      { trim: true },
    ],
    "Copying web assets from\ndist to\nios/App/App/public in 45\nms",
    "wrap-ansi-seven",
  ],
  [
    "CLIUI option vs 7.0.0",
    ["--config  Path to the project configuration file", 22, { hard: true }],
    "--config  Path to the\nproject configuration\nfile",
    "wrap-ansi-seven",
  ],
  [
    "Styled message vs 11.0.0",
    ["\x1b[32mReady to copy plugins and assets\x1b[39m", 16],
    "\x1b[32mReady to copy\x1b[39m\n\x1b[32mplugins and\x1b[39m\n\x1b[32massets\x1b[39m",
  ],
  [
    "Wide label vs 11.0.0",
    ["東京 👩‍🚀 sync test", 6, { hard: true }],
    "東京\n👩‍🚀\nsync\ntest",
  ],
  ["Tab stops vs 11.0.0", ["abcde\t123", 8, { trim: false }], "abcde   \n123"],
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
    const [input, columns, options] = args;
    return () => implementation(input, columns, options);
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
      "../vfast-string-width/index.cjs",
      "../vfast-string-truncated-width/index.cjs",
      "../vfast-wrap-ansi/index.cjs",
      "../vfast-wrap-ansi/terminal.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
