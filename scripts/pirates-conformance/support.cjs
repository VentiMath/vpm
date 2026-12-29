"use strict";
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  os = require("node:os");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-traces-"));
try {
  const probe = (side) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          path.join(__dirname, "support-worker.cjs"),
          side,
          fs.realpathSync(temp),
        ],
        { encoding: "utf8", timeout: 30000 },
      ),
    );
  const ref = probe("control");
  const rows = probe("candidate");
  assert.deepEqual(rows, ref);
  console.log(
    rows.length,
    "Babel Register errors and excerpts,",
    rows.reduce((s, row) => s + row[2], 0),
    "mapped positions passed",
  );
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

// A register worker can transform a module after inspecting a stack
// for that filename, or update the map for a previously compiled file.
function revisions(api) {
  const observed = [];
  const file = "/vpm-fixture/nonexistent.js";
  let map;
  api.install({
    environment: "node",
    handleUncaughtExceptions: false,
    overrideRetrieveSourceMap: true,
    retrieveSourceMap: () => (map ? { url: null, map } : null),
  });
  function check(source) {
    if (source)
      map = { version: 3, names: [], sources: [source], mappings: "AAAA" };
    observed.push(
      api.mapSourcePosition({ source: file, line: 1, column: 0 }).source,
    );
    if (source)
      observed.push(
        api.mapSourcePosition({ source: file + "-hit", line: 1, column: 0 })
          .source,
      );
  }
  check();
  check("a.ts");
  check("b.ts");
  api.uninstall?.();
  return observed.map((v) => (v === file ? null : v));
}
assert.deepEqual(revisions(require("source-map-support")), [
  null,
  null,
  "a.ts",
  null,
  "a.ts",
]);
assert.deepEqual(revisions(candidate("vsource-map-support")), [
  null,
  "a.ts",
  "a.ts",
  "b.ts",
  "b.ts",
]);
console.log("Late and replaced in-memory source maps checked");
