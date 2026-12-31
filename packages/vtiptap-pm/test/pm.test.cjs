"use strict";
const { test } = require("node:test");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");

// Other tests register the upstream gap cursor. Each probe needs its own registry.
for (const mode of ["cjs", "esm"])
  test(
    mode + " shares the selection, schema, commands, cursors and history",
    () => {
      const result = spawnSync(
        process.execPath,
        [path.join(__dirname, "probe.cjs"), mode],
        { encoding: "utf8", timeout: 15000 },
      );
      assert.equal(result.status, 0, result.stderr + result.stdout);
      assert.match(result.stdout, /round trip passed/);
    },
  );
