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
const { PassThrough } = require("node:stream");
function session(question, keys) {
  return (api) => async () => {
    const stdin = new PassThrough(),
      stdout = new PassThrough();
    stdout.columns = 80;
    stdout.isTTY = true;
    stdout.resume();
    const result = api({ ...question, stdin, stdout });
    setImmediate(() => stdin.write(keys));
    try {
      return (await result).answer;
    } finally {
      stdin.destroy();
      stdout.destroy();
    }
  };
}
const choices = Array.from({ length: 8 }, (_, i) => ({
  title: "Simulator " + i,
  value: i,
}));
run([
  measure(
    "Select device 2 of 8",
    session(
      { type: "select", name: "answer", message: "Target", choices },
      "\x1b[B\r",
    ),
    1,
    true,
  ),
  measure(
    "Accept app ID",
    session(
      {
        type: "text",
        name: "answer",
        message: "Package ID",
        initial: "org.example.app",
      },
      "\r",
    ),
    "org.example.app",
    true,
  ),
  measure(
    "Edit web directory",
    session(
      {
        type: "text",
        name: "answer",
        message: "Web directory",
        initial: "www",
      },
      "dist\r",
    ),
    "dist",
    true,
  ),
  measure(
    "Decline migration",
    session(
      { type: "confirm", name: "answer", message: "Overwrite?", initial: true },
      "n",
    ),
    false,
    true,
  ),
]);
