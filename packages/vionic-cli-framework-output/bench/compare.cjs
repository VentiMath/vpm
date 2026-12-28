"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const vpm = require("../package.json").name,
  upstream = require("../PROVENANCE.json").upstream.name;
const installed = require(
  path.resolve(root, fixture, "node_modules", upstream),
);
function measure(name, prepare, expected, async = false) {
  return {
    name,
    async,
    make(side) {
      return prepare(side === upstream ? installed : require(root));
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
function run(cases) {
  require("../../../scripts/bench-process.cjs")
    .run({
      root,
      upstream,
      vpm,
      cases,
      files: [
        "index.cjs",
        "package.json",
        "PROVENANCE.json",
        "bench/compare.cjs",
        fixture + "package-lock.json",
        ...Object.keys(require("../package.json").dependencies).map(
          (dep) => "../" + dep + "/index.cjs",
        ),
      ],
    })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
}
const tags = new Map([
  [20, "[info]"],
  [30, "[warn]"],
]);
function logger(api, level, msg) {
  let text;
  const output = new api.StreamOutputStrategy({
    stream: {
      write(value) {
        text = value;
        return true;
      },
    },
  });
  const log = api.createDefaultLogger({
    output,
    formatterOptions: { titleize: false, tags },
  });
  return () => {
    log[level](msg);
    return text;
  };
}
function task(api) {
  let text;
  const output = new api.StreamOutputStrategy({
    stream: {
      write(value) {
        text = value;
        return true;
      },
    },
  });
  return () => {
    const chain = output.createTaskChain();
    chain.next("Copying assets");
    chain.fail();
    return text;
  };
}
run([
  measure(
    "Tagged progress line",
    (api) => logger(api, "info", "Syncing iOS plugins"),
    "[info] Syncing iOS plugins\n",
  ),
  measure(
    "Multiline warning",
    (api) => logger(api, "warn", "No device selected\nRun again to choose one"),
    "[warn] No device selected\n       Run again to choose one\n",
  ),
  measure("Stream task failure", task, "✖ Copying assets - failed!\n"),
]);
