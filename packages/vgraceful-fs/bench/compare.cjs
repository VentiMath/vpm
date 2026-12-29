"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vgraceful-fs",
  upstream = "graceful-fs";
const fixture = "../../scripts/pirates-conformance/worker-control";
const folder = resolve(root, fixture, "node_modules/jscodeshift/src");
const file = resolve(folder, "Worker.js");
const native = require("node:fs");
const expected = native.readFileSync(file);
const names = native.readdirSync(folder).sort();
function measure(name, method, location, n, validate) {
  return {
    name,
    async: true,
    make(side) {
      const read = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      )[method];
      if (n === 1)
        return () =>
          new Promise((yes, no) =>
            read(location, (err, data) => (err ? no(err) : yes(data))),
          );
      return () =>
        new Promise((yes, no) => {
          let left = n;
          const results = new Array(n);
          for (let i = 0; i < n; i++)
            read(location, (err, data) => {
              if (err) return no(err);
              results[i] = data;
              if (!--left) yes(results);
            });
        });
    },
    validate,
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      measure("Worker source read", "readFile", file, 1, (v) =>
        assert.deepEqual(v, expected),
      ),
      measure("Source directory", "readdir", folder, 1, (v) =>
        assert.deepEqual(v, names),
      ),
      measure("24 concurrent reads", "readFile", file, 24, (rows) =>
        assert.deepEqual(rows, Array(24).fill(expected)),
      ),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "pressure.cjs",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
