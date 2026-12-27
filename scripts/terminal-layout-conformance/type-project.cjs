"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { configuration, root } = require("../platform-types.cjs");
const target = path.join(root, "packages/vinquirer-type");
const controls = path.join(__dirname, "prompts/node_modules/@inquirer");

function prepare(dir) {
  const modules = path.join(dir, "node_modules");
  fs.mkdirSync(modules, { recursive: true });
  fs.symlinkSync(controls, path.join(modules, "@inquirer"), "junction");
  for (const name of ["consumer", "errors", "formatters"]) {
    const source = path.join(target, "test", name + ".mts");
    for (const ext of ["mts", "cts"])
      fs.copyFileSync(source, path.join(dir, name + "." + ext));
  }
  fs.copyFileSync(
    path.join(target, "test/types.ts"),
    path.join(dir, "types.ts"),
  );
}
function project(dir, mode, files, install) {
  const config = configuration(files.map((file) => path.join(dir, file)));
  const opts = config.compilerOptions;
  if (mode !== "node") {
    opts.module = "ESNext";
    opts.moduleResolution = "Bundler";
  }
  if (mode === "application") {
    opts.strict = false;
    opts.skipLibCheck = true;
  }
  if (install)
    opts.paths["@inquirer/type"] = [path.join(install, "index.d.ts")];
  return config;
}
function verifyResolution(loaded, mode, install) {
  const entries = loaded.map((file) => file.replaceAll("\\", "/"));
  for (const family of mode === "node" ? ["esm", "commonjs"] : ["esm"]) {
    for (const pkg of ["confirm", "core"])
      assert.ok(
        entries.some((file) =>
          file.endsWith(
            "/@inquirer/" + pkg + "/dist/" + family + "/index.d.ts",
          ),
        ),
        pkg + " " + family,
      );
  }
  const fromUpstream = entries.some((file) =>
    file.includes("/@inquirer/type/"),
  );
  assert.equal(fromUpstream, !install, "unexpected upstream type resolution");
  if (install)
    assert.ok(
      loaded.includes(path.join(install, "index.d.ts")),
      "replacement was not loaded",
    );
}
module.exports = { prepare, project, verifyResolution, controls, target };
