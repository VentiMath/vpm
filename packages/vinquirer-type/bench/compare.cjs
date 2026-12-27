"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const {
  compile,
  clean,
  compiler,
  root,
} = require("../../../scripts/platform-types.cjs");
const {
  target,
  prepare,
  project,
  verifyResolution,
} = require("../../../scripts/terminal-layout-conformance/type-project.cjs");

const work = fs.mkdtempSync(
  path.join(fs.realpathSync(os.tmpdir()), "vpm-prompt-bench-"),
);
const tsc = compiler();
const results = path.join(__dirname, "results");
const median = (xs) => {
  const values = xs.toSorted((a, b) => a - b);
  const i = Math.floor(values.length / 2);
  return (values[i] + values[values.length - 1 - i]) / 2;
};
const modes = {
  application: "Bundler, app checking flags",
  bundler: "Bundler, strict",
  node: "NodeNext, strict ESM and CommonJS",
};
const report = {
  recorded: new Date().toISOString(),
  typescript: tsc.version,
  node: process.version,
  platform: process.platform + "/" + process.arch,
  cpu: os.cpus()[0].model,
  control: "@inquirer/type 3.0.10",
  candidate: "vinquirer-type 3.0.10",
  sha256: {},
  runs: {},
};
for (const file of [
  "packages/vinquirer-type/index.d.ts",
  "packages/vinquirer-type/portable.d.ts",
  "packages/vinquirer-type/test/consumer.mts",
  "packages/vinquirer-type/bench/compare.cjs",
  "scripts/terminal-layout-conformance/type-project.cjs",
  "scripts/terminal-layout-conformance/prompts/package-lock.json",
  "scripts/platform-types.cjs",
])
  report.sha256[file] = createHash("sha256")
    .update(fs.readFileSync(path.join(root, file)))
    .digest("hex");

function measure(side) {
  const start = performance.now();
  const output = execFileSync(
    process.execPath,
    [
      tsc.path,
      "-p",
      side + ".json",
      "--pretty",
      "false",
      "--extendedDiagnostics",
    ],
    { cwd: work, encoding: "utf8" },
  );
  const wallMs = performance.now() - start;
  const metric = (label) => {
    const match = output.match(new RegExp("^" + label + ":\\s+([0-9.]+)", "m"));
    assert.ok(match, label);
    return Number(match[1]);
  };
  return {
    side,
    wallMs,
    files: metric("Files"),
    instantiations: metric("Instantiations"),
    checkMs: metric("Check time") * 1000,
  };
}
const rows = [];
try {
  prepare(work);
  for (const [mode, label] of Object.entries(modes)) {
    for (const side of ["A", "B"]) {
      const pkg = side === "B" ? target : null;
      const files =
        mode === "node" ? ["consumer.mts", "consumer.cts"] : ["consumer.mts"];
      const config = project(work, mode, files, pkg);
      const loaded = compile(config);
      clean(loaded);
      verifyResolution(loaded.files, mode, pkg);
      fs.writeFileSync(path.join(work, side + ".json"), JSON.stringify(config));
      measure(side);
    }
    const samples = (report.runs[mode] = []);
    // Same input, fresh compiler processes. Interleave A/A controls with
    // balanced A/B and B/A runs to expose order and load effects.
    for (const order of [
      "AB",
      "AA",
      "BA",
      "BA",
      "AA",
      "AB",
      "BA",
      "AA",
      "AB",
      "AB",
      "AA",
      "BA",
    ]) {
      samples.push([...order].map(measure));
    }
    const same = samples.filter(([a, b]) => a.side === b.side);
    const cross = samples.filter(([a, b]) => a.side !== b.side);
    const times = (side) =>
      cross.map((pair) => pair.find((s) => s.side === side));
    const a = times("A"),
      b = times("B");
    const pct = (x, y) => 100 * (y.wallMs / x.wallMs - 1);
    const spread = Math.max(...same.map(([x, y]) => Math.abs(pct(x, y))));
    const changes = a.map((x, i) => pct(x, b[i]));
    const evidence = changes.every((n) => n > spread)
      ? "Higher"
      : changes.every((n) => n < -spread)
        ? "Lower"
        : "Inconclusive";
    const show = (items) => median(items.map((x) => x.wallMs)).toFixed(1);
    rows.push(
      [
        label,
        show(a),
        show(b),
        median(changes).toFixed(1) + "%",
        spread.toFixed(1) + "%",
        evidence,
      ].join(" | "),
    );
  }
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
fs.writeFileSync(
  path.join(results, "samples.json"),
  JSON.stringify(report, null, 2) + "\n",
);
const intro = [
  "# Inquirer declaration benchmarks",
  "",
  "TypeScript " +
    tsc.version +
    " compiled the [same prompt consumer](../../test/consumer.mts) with @inquirer/type 3.0.10 and vinquirer-type 3.0.10. The test uses Inquirer core 10.3.2 and confirm 5.1.21. Both inputs first passed a check of the compiler's resolved files.",
  "",
  "| Compiler settings | Upstream ms | VPM ms | Paired change | Largest A/A spread | Evidence |",
  "| --- | ---: | ---: | ---: | ---: | --- |",
  ...rows.map((row) => "| " + row + " |"),
  "",
  "The application settings disable strict mode and skip library checks. Strict modes check the declarations too. NodeNext runs both module formats. Only the VPM configuration redirects the type import.",
  "",
  "Times are median wall milliseconds including compiler startup. After warming each side, eight fresh process pairs alternate order in balanced groups, interleaved with four upstream-only control pairs. Paired change is the median percentage change across the eight comparisons. A direction is reported only if every comparison exceeds the largest control difference in that direction. Small changes in these short compilations can be noise.",
  "",
  "These measurements cover a prompt fixture. There is no runtime code or whole-site timing claim. [Raw samples and source hashes](samples.json) include file counts, check times and type instantiations. A is upstream and B is VPM.",
  "",
  "After [installing the controls](../../../../scripts/terminal-layout-conformance#prompt-types), run `node packages/vinquirer-type/bench/compare.cjs` from the repository root.",
  "",
];
fs.writeFileSync(path.join(results, "README.md"), intro.join("\n"));
console.log(rows.join("\n"));
