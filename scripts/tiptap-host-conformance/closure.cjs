"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = (name) => path.resolve(__dirname, "../../packages", name);
const meta = (name) => require(source(name) + "/package.json");
const graph = new Set();
function collect(name) {
  if (graph.has(name)) return;
  graph.add(name);
  for (const [dep, version] of Object.entries(meta(name).dependencies ?? {})) {
    assert.match(dep, /^v/, name);
    assert.equal(meta(dep).version, version, dep);
    collect(dep);
  }
}
collect("vtiptap-pm");
const pm = [...graph];

// Stage only files the packages ship. Mirror the real sibling layout rather
// than let the workspace resolve missing imports for a browser or benchmark.
function place(root, name, as = name) {
  const target = path.join(root, "node_modules", as);
  fs.mkdirSync(target, { recursive: true });
  for (const file of ["package.json", ...files(name)])
    fs.copyFileSync(path.join(source(name), file), path.join(target, file));
}
function files(name) {
  return meta(name).files.flatMap((file) =>
    file === "*.cjs"
      ? fs.readdirSync(source(name)).filter((f) => f.endsWith(".cjs"))
      : [file],
  );
}

function sources(names) {
  return names.flatMap((name) =>
    ["package.json", ...files(name).filter((f) => f.endsWith(".cjs"))]
      .map((file) => "../" + name + "/" + file),
  );
}
module.exports = { pm, place, files, sources };
