"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  a = require("node:assert/strict");
const fixture = "../../scripts/vite-files-conformance/";
const reference = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
)("picomatch");
const candidate = require("../index.cjs");
const upstream = "picomatch",
  vpm = "vpicomatch";
const ids = [
  "src/app/(control-panel)/forms/index.tsx",
  "src/rows.ts",
  "src/app/(public)/item.test.tsx",
  "src/.cache/view.ts",
  "src/score.css",
  "src/icon.svg?react",
  "/repo/.env.local",
  "/repo/.git/config",
  "/repo/sub/.npmrc",
  "/repo/demo.PEM",
  "/repo/.yarnrc.yml",
  "/repo/certs/client.P12",
];
function matches(pm, pattern, opts) {
  const test = pm(pattern, opts);
  return () => {
    let mask = 0;
    for (const id of ids) mask = 2 * mask + Number(test(id));
    return mask;
  };
}
const operations = [
  [
    "Rollup SVG filter",
    (pm) => () => pm("**/*.svg?react", { dot: true })("src/icon.svg?react"),
  ],
  ["Source extensions", (pm) => matches(pm, "**/*.{ts,tsx}")],
  [
    "Vite file exclusions",
    (pm) =>
      matches(pm, [
        "**/.env",
        "**/.env.*",
        "**/*.{crt,pem,key,p12,pfx,cer,der}",
        "**/.npmrc",
        "**/.yarnrc.yml",
        "**/.git/**",
      ], { dot: true, nocase: true, matchBase: false }),
  ],
  [
    "Directory scan parts",
    (pm) => () =>
      pm.scan("src/app/\\(public\\)/**/*.{ts,tsx}", { parts: true }).parts
        .length,
  ],
  ["Nested glob", (pm) => matches(pm, "src/**/!(*.test).tsx")],
];
const cases = operations.map(([name, make]) => {
  const x = make(reference),
    y = make(candidate);
  for (let i = 0; i < ids.length * 2; i++) a.equal(x(), y());
  return {
    name,
    make: (line) => make(line === upstream ? reference : candidate),
    validate: (value) => a.equal(value, x()),
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "scan.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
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
