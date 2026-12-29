"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs");
const { resolve, dirname, join } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vwrite-file-atomic",
  upstream = "write-file-atomic",
  fixture = "../../scripts/pirates-conformance/worker-control";
const src = fs.readFileSync(
  resolve(root, fixture, "node_modules/jscodeshift/src/Worker.js"),
  "utf8",
);
function measure(name, options) {
  let path;
  return {
    name,
    async: true,
    make(side) {
      const write = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      path = join(
        dirname(process.env.VPM_BENCH_WORKER),
        process.pid + "-worker.js",
      );
      fs.writeFileSync(path, "previous");
      return () =>
        new Promise((yes, no) => {
          const done = (err) => (err ? no(err) : yes(true));
          if (options) write(path, src, options, done);
          else write(path, src, done);
        });
    },
    validate(ok) {
      assert.equal(ok, true);
      assert.equal(fs.readFileSync(path, "utf8"), src);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      measure("Worker callback with default fsync"),
      measure("Worker callback with fsync disabled", { fsync: false }),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
      "../vsignal-exit/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
