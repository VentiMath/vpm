"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const os = require("node:os"),
  fs = require("node:fs");
const root = path.resolve(__dirname, ".."),
  controls = "../../scripts/terminal-layout-conformance/discovery/";
const fixture = require("node:module").createRequire(
  path.resolve(root, controls, "package.json"),
);
const upstream = "escalade",
  vpm = "vescalade";
const original = process.cwd();
let site;
function setup() {
  if (site) return;
  site = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-discovery-bench-")),
  );
  fs.mkdirSync(path.join(site, "src", "app", "pages"), { recursive: true });
  for (const name of [
    "package.json",
    "bun.lock",
    "README.md",
    "tsconfig.json",
    "src/app/pages/main.ts",
  ])
    fs.writeFileSync(path.join(site, name), "");
  process.chdir(site);
}
const cases = [
  ["Browserslist from project root", ".", false, true],
  ["Yargs from nested directory", "src/app/pages", false, false],
  ["File as starting path", "src/app/pages/main.ts", false, false],
  ["Async nested discovery", "src/app/pages", true, false],
].map(([name, source, async, folder]) => ({
  name,
  async,
  make(line) {
    setup();
    const walk =
      line === upstream
        ? fixture(async ? "escalade" : "escalade/sync")
        : require(async ? root : path.join(root, "sync.cjs"));
    const start = source === "." ? source : path.resolve(site, source);
    const visit = folder
      ? (dir, names) => (names.includes("package.json") ? dir : "")
      : (dir, names) =>
          names.includes("package.json") ? "package.json" : undefined;
    return () => walk(start, visit);
  },
  validate(result) {
    assert.equal(result, folder ? site : path.join(site, "package.json"));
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
      "sync.cjs",
      "paths.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      controls + "package-lock.json",
    ],
    cleanup() {
      if (site) {
        process.chdir(original);
        fs.rmSync(site, { recursive: true, force: true });
      }
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
