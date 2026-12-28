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
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const dirs = Array.from({ length: 24 }, (_, i) => "/sdk/tools/" + i).join(
  path.delimiter,
);
const opts = { env: { PATH: dirs, SDK_HOME: "/sdk" } };
const chunk = Buffer.alloc(8192, 97);
function capture(api) {
  class Command extends api.Subprocess {
    spawn() {
      const child = Object.assign(new EventEmitter(), {
        stdout: new PassThrough(),
        stderr: new PassThrough(),
      });
      queueMicrotask(() => {
        for (let i = 0; i < 8; i++) child.stdout.write(chunk);
        child.stderr.end("notice");
        child.stdout.end();
        queueMicrotask(() => child.emit("close", 0, null));
      });
      return child;
    }
  }
  return async () => (await new Command("gradle", []).output()).length;
}
run([
  measure("24 clean PATH entries", (api) => () => api.convertPATH(dirs), dirs),
  measure(
    "Prepare a build command",
    (api) => () =>
      new api.Subprocess("./gradlew", ["assemble"], opts).options.env.PATH,
    dirs,
  ),
  measure("Capture 64 KiB plus stderr", capture, 65536, true),
]);
