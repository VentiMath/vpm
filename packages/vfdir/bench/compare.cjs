"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const root = path.resolve(__dirname, ".."),
  a = require("node:assert/strict");
const fixture = "../../scripts/vite-files-conformance/";
const { fdir: reference } = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
)("fdir");
const { fdir: candidate } = require("../index.cjs");
const upstream = "fdir",
  vpm = "vfdir";
const src = fs.mkdtempSync(path.join(os.tmpdir(), "vfdir-bench-"));
for (let i = 0; i < 16; i++) {
  const dir = path.join(src, "group-" + i);
  fs.mkdirSync(dir);
  for (let j = 0; j < 10; j++)
    fs.writeFileSync(
      path.join(dir, "page-" + j + [".tsx", ".css", ".ts", ".test.tsx"][j % 4]),
      "",
    );
}
const filtered = (C) =>
  new C({
    relativePaths: true,
    resolveSymlinks: true,
    pathSeparator: "/",
    filters: [
      (name, dir) =>
        !dir && name.endsWith(".tsx") && !name.endsWith(".test.tsx"),
    ],
    exclude: (name) => name.endsWith("-0"),
  });
const operations = [
  ["Base path walk", (C) => new C().withBasePath().withDirs(), false, 177],
  [
    "Vite glob",
    (C) => new C().withBasePath().withDirs().glob("**/*.{ts,tsx}"),
    false,
    112,
  ],
  ["Filtered relative walk", filtered, false, 45],
  ["Async relative walk", filtered, true, 45],
];
const cases = operations.map(([name, build, async, size]) => {
  const expected = build(reference).crawl(src).sync().sort();
  a.equal(expected.length, size);
  return {
    name,
    async,
    make(line) {
      const C = line === upstream ? reference : candidate;
      return async
        ? () => build(C).crawl(src).withPromise()
        : () => build(C).crawl(src).sync();
    },
    validate(value) {
      a.deepEqual(value.sort(), expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    cleanup: () => fs.rmSync(src, { recursive: true, force: true }),
    files: [
      "index.cjs",
      "walk.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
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
