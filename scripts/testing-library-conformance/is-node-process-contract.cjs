"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("is-node-process"),
  v = require(directory("vis-node-process"));
const vm = require("node:vm"),
  fs = require("node:fs");
function probe(file) {
  const ctx = { module: { exports: {} }, require };
  vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx);
  return (p) => {
    ctx.process = p;
    return ctx.module.exports.isNodeProcess();
  };
}
const old = probe(get.resolve("is-node-process")),
  next = probe(directory("vis-node-process") + "/index.cjs");
a.equal(v.isNodeProcess(), ref.isNodeProcess());
for (const p of [
  undefined,
  {},
  process,
  { browser: true },
  { release: { name: "node" } },
  ...["browser", "worker", "renderer", undefined].flatMap((type) =>
    ["", "24.0.0", undefined].map((node) => ({ type, versions: { node } })),
  ),
])
  a.equal(next(p), old(p));
const bundle = require("esbuild").buildSync({
  stdin: {
    contents:
      'import {isNodeProcess} from "vis-node-process";globalThis.allowed=!isNodeProcess()',
    resolveDir: __dirname,
  },
  platform: "browser",
  alias: { "vis-node-process": directory("vis-node-process") + "/index.mjs" },
  bundle: true,
  write: false,
});
const page = {};
vm.runInNewContext(bundle.outputFiles[0].text, page);
a.equal(page.allowed, true);
