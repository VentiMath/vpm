"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const { writeFileSync, realpathSync } = require("node:fs");
const { resolve, dirname, join } = require("node:path");
const { createRequire } = require("node:module");
const root = resolve(__dirname, ".."),
  vpm = "vbabel-register",
  upstream = "@babel/register";
const fixture = "../../scripts/pirates-conformance/worker-control";
const local = createRequire(resolve(root, fixture, "package.json"));
process.env.NODE_PATH = resolve(root, fixture, "node_modules");
delete process.env.BABEL_DISABLE_CACHE;
let register, options, cwd, visits, attempts;
function setup(side) {
  if (register) return;
  cwd = realpathSync(dirname(process.env.VPM_BENCH_WORKER));
  process.env.BABEL_CACHE_PATH = join(cwd, process.pid + ".json");
  const plugins = [
    "class-properties",
    "nullish-coalescing-operator",
    "optional-chaining",
    "modules-commonjs",
    "private-methods",
  ].map((name) => local("@babel/plugin-transform-" + name).default);
  const reporter = () => ({
    visitor: {
      Program() {
        visits++;
      },
    },
  });
  options = {
    cwd,
    extensions: [".js", ".ts", ".tsx"],
    configFile: false,
    babelrc: false,
    cache: false,
    presets: [local("@babel/preset-typescript").default],
    plugins: [...plugins, reporter],
    ignore: [/excluded/],
  };
  register = side === vpm ? require(root) : local(upstream);
  register.revert();
}
function transforms(name, cache, excluded = false) {
  return {
    name,
    make(side) {
      setup(side);
      register({ ...options, cache });
      attempts = visits = 0;
      const file = join(
        cwd,
        (excluded ? "excluded" : "example") +
          process.pid +
          (excluded ? ".js" : ".ts"),
      );
      writeFileSync(
        file,
        excluded
          ? "module.exports=23"
          : "class Row { #value: number = 23; get(){return this.#value} }\nmodule.exports=new Row()?.get() ?? 0;",
      );
      return () => {
        attempts++;
        delete require.cache[file];
        return require(file);
      };
    },
    validate(value) {
      assert.equal(value, 23);
      if (excluded) assert.equal(visits, 0);
      else if (cache) assert.equal(visits, 1);
      else assert.equal(visits, attempts);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      {
        name: "Register and revert",
        make(side) {
          setup(side);
          const table = require("node:module")._extensions;
          const original = table[".js"];
          return () => {
            register(options);
            register.revert();
            return table[".js"] === original;
          };
        },
        validate(v) {
          assert.equal(v, true);
        },
      },
      transforms("TypeScript transform", false),
      transforms("Cached TypeScript reload", true),
      transforms("Ignored file", false, true),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "cache.cjs",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
      ...[
        "vclone-deep",
        "vfind-cache-dir",
        "vpirates",
        "vsource-map-support",
      ].map((name) => "../" + name + "/index.cjs"),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
