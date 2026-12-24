"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/vite-files-conformance/";
const reference = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
)("tinyglobby");
const candidate = require("../index.cjs"),
  upstream = "tinyglobby",
  vpm = "vtinyglobby";
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vtiny-bench-"));
const files = [
  "index.html",
  "dist/index.html",
  "coverage/report.html",
  "node_modules/pkg/demo.html",
];
for (let i = 0; i < 12; i++)
  for (let j = 0; j < 4; j++)
    for (const ext of ["tsx", "test.tsx", "ts", "css"])
      files.push("src/area-" + i + "/page-" + j + "." + ext);
for (const f of files) {
  const file = path.join(cwd, f);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "");
}
const ops = [
  [
    "Vite HTML discovery",
    "**/*.html",
    {
      absolute: true,
      ignore: [
        "**/node_modules/**",
        "**/dist/**",
        "**/coverage/**",
        "**/__tests__/**",
      ],
    },
    true,
    1,
  ],
  [
    "Eager TSX imports",
    [cwd + "/src/**/*.tsx", "!**/*.test.tsx"],
    {
      absolute: true,
      expandDirectories: false,
      ignore: ["**/node_modules/**"],
    },
    true,
    48,
  ],
  [
    "CSS watch paths",
    "**/*.css",
    {
      absolute: true,
      expandDirectories: false,
      ignore: ["**/node_modules/**"],
    },
    false,
    48,
  ],
  [
    "Nested exports",
    "./src/area-3/*.ts",
    { expandDirectories: false, ignore: ["node_modules"] },
    false,
    4,
  ],
];
const cases = ops.map(([name, p, opts, async, size]) => {
  const opt = { cwd, ...opts },
    expected = reference.globSync(p, opt).sort();
  a.equal(expected.length, size);
  return {
    name,
    async,
    make(line) {
      const g = line === upstream ? reference : candidate;
      return async ? () => g.glob(p, opt) : () => g.globSync(p, opt);
    },
    validate(result) {
      a.deepEqual(result.sort(), expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    cleanup: () => fs.rmSync(cwd, { recursive: true, force: true }),
    files: [
      "index.cjs",
      "patterns.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vfdir/index.cjs",
      "../vfdir/walk.cjs",
      "../vpicomatch/index.cjs",
      "../vpicomatch/scan.cjs",
      "../vminimatch/index.cjs",
      "../vminimatch/matcher.cjs",
      "../vbrace-expansion/index.cjs",
      "../vbalanced-match/index.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
