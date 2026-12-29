"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const assert = require("node:assert/strict");

// Keep date probes and timings independent of results cached by an earlier query.
process.env.BROWSERSLIST_DISABLE_CACHE = "1";
process.env.BROWSERSLIST_IGNORE_OLD_DATA = "1";
const application = [
  [">0.2%", "not dead", "not op_mini all"],
  ["last 1 chrome version", "last 1 firefox version", "last 3 safari version"],
];
function folder(name) {
  if (process.env.VPM_LEAF_INSTALL) {
    const req = createRequire(
      path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
    );
    return path.dirname(req.resolve(name + "/package.json"));
  }
  return path.resolve(__dirname, "../../packages", name);
}
// Clone only the consuming module. All other dependencies resolve from the
// pinned graph in this directory. No import hooks or edits to the caller.
const modern = path.join(__dirname, "current");
const source = createRequire(path.join(modern, "package.json"));
function current(...names) {
  return caller(modern, names);
}
function graph(...names) {
  return caller(__dirname, names);
}
// Lazy imports can run well after Browserslist returns, including inside
// benchmark iterations. Own the private graphs for the worker lifetime.
const graphs = [];
process.once("exit", () => {
  for (const dir of graphs) fs.rmSync(dir, { recursive: true, force: true });
});
function caller(base, names) {
  const dir = fs.mkdtempSync(path.join(base, "node_modules", ".graph-"));
  graphs.push(dir);

  const modules = path.join(dir, "node_modules");
  fs.cpSync(
    path.join(base, "node_modules/browserslist"),
    path.join(modules, "browserslist"),
    { recursive: true },
  );
  const load = createRequire(path.join(dir, "package.json"));
  const fromCaller = createRequire(load.resolve("browserslist"));
  for (const name of names) {
    const target = folder("v" + name);
    fs.symlinkSync(target, path.join(modules, name), "dir");
    assert.equal(
      fs.realpathSync(fromCaller.resolve(name + "/package.json")),
      fs.realpathSync(path.join(target, "package.json")),
    );
  }
  return load("browserslist");
}
function outcome(fn, query, options) {
  try {
    return { value: fn(query, options) };
  } catch (error) {
    return { error: error.name, message: error.message };
  }
}
function check(expected, actual, queries) {
  let count = 0;
  for (const query of queries) {
    const result = expected(query);
    assert.deepEqual(actual(query), result, JSON.stringify(query));
    count++;
  }
  return count;
}
function unknown(expected, actual, query) {
  const refusal = outcome(expected, query);
  assert.ok(refusal.error);
  assert.deepEqual(outcome(actual, query), refusal);
  assert.deepEqual(actual(query, { ignoreUnknownVersions: true }), []);
}
module.exports = {
  application,
  folder,
  graph,
  current,
  source,
  check,
  unknown,
};
