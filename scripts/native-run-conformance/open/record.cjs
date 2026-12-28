"use strict";
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { compileFunction } = require("node:vm");
const { EventEmitter } = require("node:events");
const path = require("node:path");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const reference = path.join(tools, "open/index.js");
const candidate = process.env.VPM_LEAF_INSTALL
  ? path.resolve(process.env.VPM_LEAF_INSTALL, "node_modules/vopen/index.cjs")
  : path.resolve(__dirname, "../../../packages/vopen/index.cjs");

// Give both modules the same synthetic platform and child lifecycle.
// Neither launch path has access to child_process through its imports.
function record(filename, platform, fail = false) {
  const local = createRequire(filename),
    mod = { exports: {} };
  const host = {
    platform,
    arch: "x64",
    env: { SystemRoot: "C:\\Windows", SYSTEMROOT: "C:\\Windows" },
    versions: {},
  };
  let last;
  const spawn = (command, args, options) => {
    const child = new EventEmitter();
    last = { command, args, options, child, released: false };
    child.unref = () => {
      last.released = true;
    };
    if (fail) child.on("error", () => {}); // Protect the control from an unhandled error.
    queueMicrotask(() => {
      if (fail)
        child.emit(
          "error",
          Object.assign(new Error("missing"), { code: "ENOENT" }),
        );
      else child.emit("spawn");
      child.emit("close", fail ? 1 : 0, null);
    });
    return child;
  };
  const lookup = (id) => {
    switch (id) {
      case "node:child_process":
      case "child_process":
        return { spawn };
      case "node:process":
      case "process":
        return host;
      case "is-wsl":
      case "vis-wsl":
        return false;
      case "is-docker":
        return () => false;
      case "fs":
      case "node:fs":
      case "path":
      case "node:path":
      case "os":
      case "define-lazy-prop":
        return local(id);
      default:
        throw new Error("Unexpected launcher import: " + id);
    }
  };
  const run = compileFunction(
    readFileSync(filename, "utf8"),
    ["require", "module", "exports", "__dirname", "process"],
    { filename },
  );
  run(lookup, mod, mod.exports, path.dirname(filename), host);
  return { open: mod.exports, last: () => last };
}
module.exports = { reference, candidate, record, tools };
