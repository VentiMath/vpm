"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const cwd = path.resolve(root, "../../scripts/astryx-cli-conformance");
const reference = path.join(
  cwd,
  "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
const candidate = path.join(root, "bin.cjs");
const median = (xs) => {
  const a = xs.toSorted((a, b) => a - b),
    i = a.length / 2;
  return (a[i - 1] + a[i]) / 2;
};
const round = (x) => Number(x.toFixed(2));
const results = [];
const { fixture, commands, measureOutput } = require(
  path.join(cwd, "project.cjs"),
);
const project = fixture();
try {
  for (const args of [
    ["component", "Button"],
    ["docs", "tokens"],
    ["template", "dashboard", "--skeleton"],
    ...commands,
  ]) {
    let expected;
    function launch(bin) {
      project.reset();
      const start = performance.now();
      const out = execFileSync(process.execPath, [bin, "--json", ...args], {
        cwd: project.cwd,
        timeout: 30000,
        encoding: "utf8",
      });
      const elapsed = performance.now() - start;
      const sample = measureOutput(project, JSON.parse(out));
      expected ??= sample;
      assert.deepEqual(sample, expected);
      return elapsed;
    }
    launch(reference);
    launch(candidate);
    const pairs = [];
    for (let i = 0; i < 12; i++) {
      const control = i % 3 === 1,
        first = i % 2 === 0;
      const second = control ? reference : candidate;
      const a = launch(first ? reference : second),
        b = launch(first ? second : reference);
      pairs.push({
        control,
        referenceFirst: first,
        referenceMs: first ? a : b,
        secondMs: first ? b : a,
      });
    }
    const cases = pairs.filter((x) => !x.control);
    const delta = (x) => 100 * (x.secondMs / x.referenceMs - 1);
    const control = Math.max(
      ...pairs.filter((x) => x.control).map((x) => Math.abs(delta(x))),
    );
    const row = {
      command: args.join(" "),
      referenceMs: round(median(cases.map((x) => x.referenceMs))),
      vpmMs: round(median(cases.map((x) => x.secondMs))),
      pairedChangePct: round(median(cases.map(delta))),
      maxControlPct: round(control),
      clearGain: cases.every((x) => delta(x) < -Math.max(control, 2)),
    };
    console.log(row);
    results.push({ ...row, pairs });
  }
} finally {
  project.cleanup();
}
const files = [
  "../../scripts/astryx-cli-conformance/project.cjs",
  ...require("../package.json").files.filter((f) => /\.br$|\.cjs$/.test(f)),
  "package.json",
  "bench/compare.cjs",
  "../../scripts/astryx-cli-conformance/package-lock.json",
];
const inputs = Object.fromEntries(
  files.map((f) => [
    f,
    createHash("sha256")
      .update(fs.readFileSync(path.resolve(root, f)))
      .digest("hex"),
  ]),
);
fs.writeFileSync(
  path.join(
    __dirname,
    "results",
    process.versions.bun ? "bun.json" : "node.json",
  ),
  JSON.stringify(
    {
      node: process.version,
      bun: process.versions.bun,
      version: "0.7.36",
      inputs,
      results,
    },
    null,
    2,
  ) + "\n",
);
