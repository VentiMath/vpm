"use strict";
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const control = "../../scripts/uuid-conformance";
const valid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const cases = [
  ["Generate v4", (v4) => v4, (id) => assert.match(id, valid)],
  [
    "Create mock row",
    (v4) => {
      const input = { title: "Practice", complete: false };
      return () => ({ ...input, id: input.id || v4() });
    },
    (row) => {
      assert.match(row.id, valid);
      assert.equal(row.title, "Practice");
    },
  ],
  [
    "Mixed batch of 16 rows",
    (v4) => {
      const records = Array.from({ length: 16 }, (_, n) => ({
        id: n % 2 ? "existing-" + n : "",
        title: "Practice",
      }));
      return () => records.map((row) => ({ ...row, id: row.id || v4() }));
    },
    (rows) => {
      assert.equal(rows.length, 16);
      assert.equal(new Set(rows.map((r) => r.id)).size, 16);
      rows.forEach((row, i) =>
        i % 2
          ? assert.equal(row.id, "existing-" + i)
          : assert.match(row.id, valid),
      );
    },
  ],
].map(([name, create, validate]) => ({
  name,
  async make(file) {
    const { v4 } = await import(pathToFileURL(file));
    return create(v4);
  },
  validate,
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: path.resolve(
      root,
      control,
      "node_modules/uuid/dist/esm-browser/index.js",
    ),
    vpm: path.resolve(root, "lib/v4.js"),
    cases,
    files: [
      "lib/v4.js",
      "lib/bytes.js",
      "lib/rng.js",
      "lib/stringify.js",
      "bench/application.cjs",
      "PROVENANCE.json",
      "package.json",
      control + "/package-lock.json",
      control + "/node_modules/uuid",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
