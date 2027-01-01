"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { createHash } = require("node:crypto");

// The app has no direct scheduler import. Test exactly the override React
// DOM consumes so a second top-level vscheduler cannot mask a broken pin.
module.exports = function check(dir, manager, run, item, fresh, installOnly) {
  const root = fs.realpathSync(dir);
  const fromSite = createRequire(path.join(root, "package.json"));
  const fromReact = createRequire(fromSite.resolve("react-dom"));
  const entry = fromReact.resolve("scheduler");
  const installed = path.join(root, "node_modules", "scheduler");
  assert.equal(entry, path.join(installed, "index.cjs"));
  assert.equal(fromReact("scheduler/package.json").name, "vscheduler");
  assert.equal(fromReact("scheduler/package.json").version, item.version);
  for (const [name, hash] of Object.entries({
    ...item.sourceFiles,
    "package.json": item.packageJsonSHA256,
  })) {
    const file = fs.readFileSync(path.join(installed, name));
    assert.equal(createHash("sha256").update(file).digest("hex"), hash, name);
  }
  if (fresh) return;
  for (const runtime of ["node", "bun"]) {
    process.stdout.write(
      run(runtime, [__dirname + "/contract.cjs"], root, {
        VPM_SCHEDULER_ENTRY: entry,
      }),
    );
  }
  if (!installOnly)
    process.stdout.write(
      run("node", [__dirname + "/browser.cjs"], root, {
        VPM_SCHEDULER_INSTALL: root,
        VPM_REACT_MODE: manager === "npm" ? "production" : "development",
      }),
    );
  console.log(
    manager,
    "React DOM override verified on fresh and frozen installs",
  );
};
