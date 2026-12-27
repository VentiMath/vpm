"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { compileFunction } = require("node:vm");
const { createRequire } = require("node:module");
const { load } = require("./callers.cjs");
const fixture = createRequire(path.join(__dirname, "args/package.json"));
const cli = path.join(__dirname, "args/node_modules/msw-command.js");
const register = compileFunction(
  fs.readFileSync(cli, "utf8").replace(/^#![^\n]+/, ""),
  ["require"],
  { filename: cli },
);

function command(overrides) {
  const { Yargs } = load(
    path.join(path.dirname(fixture.resolve("yargs")), "build/index.cjs"),
    overrides,
  );
  return (tokens, width = 80) => {
    const args = Yargs(tokens).scriptName("msw").exitProcess(false).wrap(width);
    const observed = {};
    // Use the real command builder. Capture parse output rather than writing
    // to stdout or letting an initializer touch the filesystem.
    const chain = new Proxy(args, {
      get(target, prop) {
        if (prop === "argv") {
          return target.parse(tokens, (err, values, output) => {
            observed.error = err?.message;
            observed.output = output;
            observed.values = { ...values };
          });
        }
        const fn = target[prop];
        return (...params) =>
          fn.apply(target, params) === target
            ? chain
            : assert.fail("Unexpected chain");
      },
    });
    register((id) => {
      if (id === "yargs") return chain;
      assert.equal(id, "./init");
      return (argv) => {
        observed.init = { ...argv };
      };
    });
    return observed;
  };
}
module.exports = { fixture, command };
