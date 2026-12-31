"use strict";
// Bun shares ProseMirror's selection registry across test files. StarterKit
// already uses the upstream "gapcursor" provider. Run the replacement with
// its own registry, preserving the real duplicate-registration exception.
if (process.versions.bun) {
  const { test } = require("node:test");
  const assert = require("node:assert/strict");
  const path = require("node:path");
  const { spawnSync } = require("node:child_process");
  test("gap cursor selections in a separate ProseMirror registry", () => {
    const file = path.join(__dirname, "registry/gap.test.cjs");
    const result = spawnSync(process.execPath, ["test", file], {
      encoding: "utf8",
      timeout: 10000,
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
} else {
  require("./registry/gap.test.cjs");
}
