"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vneo-async",
  upstream = "neo-async";
const fixture = "../../scripts/pirates-conformance/worker-control";
function dispatch(name, size, deferred = false) {
  const files = Array.from({ length: size }, (_, i) => "entry-" + i + ".ts");
  const bytes = files.join("").length;
  return {
    name,
    async: deferred,
    make(side) {
      const { each } = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      let total = 0,
        completed;
      function immediate(file, next) {
        total += file.length;
        next();
      }
      function later(file, next) {
        queueMicrotask(() => {
          total += file.length;
          next();
        });
      }
      function complete(error) {
        if (error) throw error;
        completed = total;
      }
      if (!deferred)
        return () => {
          total = 0;
          completed = -1;
          each(files, immediate, complete);
          return completed;
        };
      return () =>
        new Promise((yes, no) => {
          total = 0;
          each(files, later, (error) => (error ? no(error) : yes(total)));
        });
    },
    validate(n) {
      assert.equal(n, bytes);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      dispatch("Empty batch", 0),
      dispatch("24 inline callbacks", 24),
      dispatch("50 inline callbacks", 50),
      dispatch("50 queued callbacks", 50, true),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
