"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { application, folder } = require("./graph.cjs");
const { control, generate, plugins } = require("./targets-data.cjs");
const root = folder("vbabel-helper-compilation-targets");
const own = require(root),
  reference = control("@babel/helper-compilation-targets");
assert.equal(Object.keys(plugins).length, 49);
for (const [name, data] of Object.entries(generate()))
  assert.equal(fs.readFileSync(path.join(root, name), "utf8"), data);
assert.deepEqual(own.TargetNames, reference.TargetNames);
assert.deepEqual(own.unreleasedLabels, reference.unreleasedLabels);
const opts = { ignoreBrowserslistConfig: true };
const empty = new Set();
const inputs = [
  {},
  { node: "current" },
  { node: 24, deno: "2.5", electron: "37.10" },
  { safari: "TP" },
  { esmodules: true },
  { esmodules: "intersect" },
  { browsers: application[0], chrome: "150", node: "24" },
];
for (const browsers of [
  ...application,
  "defaults",
  "dead",
  "last 2 versions",
  "last 1 major version",
  "maintained node versions",
  "baseline 2024",
  "chrome 100, and_chr 98, firefox 120, and_ff 115",
  "safari tp, safari 17.6",
  "ios 9, safari 9, ie 11, android 41, op_mob 10",
  "node 24",
  "electron 37.10",
  "op_mini all",
  [],
]) {
  for (const esmodules of [false, "intersect"])
    inputs.push({ browsers, esmodules });
}
let comparisons = 0,
  previews = 0;
for (const input of inputs) {
  const expected = reference.default(input, opts);
  const targets = own.default(input, opts);
  assert.deepEqual(targets, expected, JSON.stringify(input));
  assert.deepEqual(
    own.prettifyTargets(targets),
    reference.prettifyTargets(expected),
  );
  const args = [plugins, empty, empty, targets, null];
  assert.deepEqual(
    [...own.filterItems(...args)],
    [...reference.filterItems(...args)],
  );
  for (const name of Object.keys(plugins)) {
    const need = reference.isRequired(name, expected);
    assert.equal(own.isRequired(name, targets), need, name);
    const reasons = own.getInclusionReasons(name, targets, plugins);
    if (targets.safari === "tp" && !plugins[name].safari) {
      // Upstream asks a numeric version parser to format "tp" for missing support.
      assert.throws(
        () => reference.getInclusionReasons(name, expected, plugins),
        /Invalid version syntax: tp/,
      );
      assert.equal(reasons.safari, "tp");
      assert.equal(need, true);
      previews++;
    } else
      assert.deepEqual(
        reasons,
        reference.getInclusionReasons(name, expected, plugins),
        name,
      );
    comparisons++;
  }
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "targets-"));
try {
  const file = path.join(dir, "package.json");
  const [production, development] = application;
  fs.writeFileSync(
    file,
    JSON.stringify({ browserslist: { production, development } }),
  );
  for (const browserslistEnv of ["production", "development"]) {
    const env = { configPath: dir, browserslistEnv };
    for (const configFile of [undefined, file]) {
      const found = [];
      const actual = own.default(
        {},
        { ...env, configFile, onBrowserslistConfigFound: (f) => found.push(f) },
      );
      assert.deepEqual(found, [file]);
      assert.deepEqual(actual, reference.default({}, { ...env, configFile }));
    }
  }
  fs.writeFileSync(file, JSON.stringify({ browserslist: ["chrome 150"] }));
  assert.deepEqual(
    own.default({}, { configPath: dir, browserslistEnv: "production" }),
    { chrome: "150.0.0" },
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
assert.ok(previews > 0);
console.log(
  inputs.length +
    " target sets, " +
    comparisons +
    " transform decisions, " +
    previews +
    " Safari preview explanations recovered and two project environments checked",
);
