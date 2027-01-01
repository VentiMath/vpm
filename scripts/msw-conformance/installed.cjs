"use strict";
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const checkInstalled = require("../testing-library-conformance/installed.cjs");
const checkStatuses = require("../statuses-conformance/installed.cjs");

module.exports = function check(dir, manager, run, installOnly = false) {
  const consumer = createRequire(path.join(dir, "package.json"));
  const script = consumer.resolve("vmsw/mockServiceWorker.js");
  assert.equal(
    fs.realpathSync(script),
    fs.realpathSync(path.join(dir, "node_modules/vmsw/mockServiceWorker.js")),
  );
  checkStatuses(dir, run);
  for (const [name, probe] of [
    ["vmswjs-interceptors", "interceptors.cjs"],
    ["vmsw", "handlers.cjs"],
  ]) {
    const file = path.join(__dirname, probe);
    checkInstalled(name, dir, file, manager);
    if (!installOnly)
      process.stdout.write(
        run("node", [file, "--chrome"], dir, { VPM_LEAF_INSTALL: dir }),
      );
  }
};
