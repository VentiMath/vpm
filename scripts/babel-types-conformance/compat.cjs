"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  { createRequire } = require("node:module"),
  assert = require("node:assert/strict");
const { folder } = require("./isolated.cjs"),
  generate = require("./compat-data.cjs");
const control = path.join(__dirname, "targets-control"),
  load = createRequire(path.join(control, "package.json"));
const queries = [
  [">0.2%", "not dead", "not op_mini all"],
  ["last 1 chrome version", "last 1 firefox version", "last 3 safari version"],
];
function targets(vpm) {
  const tmp = fs.mkdtempSync(path.join(control, "probe-"));
  try {
    const base = path.join(tmp, "node_modules/@babel");
    fs.mkdirSync(base, { recursive: true });
    const helper = "@babel/helper-compilation-targets";
    fs.cpSync(
      path.dirname(load.resolve(helper + "/package.json")),
      path.join(tmp, "node_modules", helper),
      { recursive: true },
    );
    const src = vpm
      ? folder("vbabel-compat-data")
      : path.join(control, "node_modules/@babel/compat-data");
    fs.symlinkSync(src, path.join(base, "compat-data"), "dir");
    const site = createRequire(path.join(tmp, "package.json")),
      fromHelper = createRequire(site.resolve(helper));
    for (const name of ["plugins", "native-modules"]) {
      const actual = fromHelper.resolve("@babel/compat-data/" + name);
      assert.equal(fs.realpathSync(path.dirname(actual)), fs.realpathSync(src));
    }
    return site(helper);
  } finally {
    fs.rmSync(tmp, { force: true, recursive: true });
  }
}
function run() {
  const root = folder("vbabel-compat-data"),
    data = require(root);
  for (const stem of ["plugins", "native-modules"]) {
    const names = load("@babel/compat-data/" + stem),
      table = require(root + "/" + stem + ".cjs");
    assert.deepStrictEqual(table, names);
    assert.deepEqual(Object.keys(table), Object.keys(names));
    assert.equal(
      fs.readFileSync(root + "/" + stem + ".cjs", "utf8"),
      generate(stem),
    );
  }
  const ref = targets(false),
    own = targets(true);
  let steps = 0;
  const plugins = load("@babel/compat-data/plugins");
  for (const browsers of [
    ...queries,
    ["safari 10", "ios_saf 10.3", "chrome 60", "firefox 55"],
    ["defaults"],
  ]) {
    for (const esmodules of [false, true, "intersect"]) {
      const resolve = (h) =>
        h.default({ browsers, esmodules }, { ignoreBrowserslistConfig: true });
      const actual = resolve(own);
      assert.deepEqual(actual, resolve(ref));
      for (const name in plugins) {
        assert.equal(
          own.isRequired(name, actual),
          ref.isRequired(name, actual),
        );
        assert.deepEqual(
          own.getInclusionReasons(name, actual, data.plugins),
          ref.getInclusionReasons(name, actual, plugins),
        );
        steps++;
      }
      const filter = (h, dict) => [
        ...h.filterItems(dict, new Set(), new Set(), actual),
      ];
      assert.deepEqual(filter(own, data.plugins), filter(ref, plugins));
    }
  }
  for (const [name, entry] of Object.entries(plugins))
    for (const [engine, min] of Object.entries(entry)) {
      if (!/^\d+(\.\d+){0,2}$/.test(min)) continue;
      const nums = min.split(".").map(Number);
      while (nums.length < 3) nums.push(0);
      const prev = nums.slice();
      const j = prev.findLastIndex((x) => x > 0);
      if (j >= 0) {
        prev[j]--;
        prev.fill(99, j + 1);
      }
      for (const version of [prev.join("."), nums.join(".")]) {
        const query = { [engine]: version };
        assert.equal(
          own.isRequired(name, query),
          ref.isRequired(name, query),
          name + " " + engine + " " + version,
        );
        steps++;
      }
    }
  console.log(
    steps,
    "target decisions matched including both application browser queries and 12 module/target combinations",
  );
}
module.exports = { queries, targets };
if (require.main === module) run();
