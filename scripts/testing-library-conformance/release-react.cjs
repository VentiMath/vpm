"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const installed = require("./installed.cjs");
const accessibility = path.resolve(__dirname, "../dom-accessibility-api-conformance");

function verifyInstall(dir, manifest) {
  // Resolve from each caller as well as from the consumer. A second copy of
  // React breaks hooks and a second copy of the DOM adapter splits config.
  const app = createRequire(path.join(dir, "package.json"));
  for (const pkg of manifest.packages) {
    const entry = app.resolve(pkg.name + "/package.json");
    const local = createRequire(entry);
    const meta = local(entry);
    assert.equal(meta.name, pkg.name);
    assert.equal(meta.version, pkg.version);
    assert.deepEqual(meta.dependencies || {}, pkg.dependencies);
    for (const dependency of [
      ...Object.keys(pkg.dependencies),
      ...Object.keys(meta.peerDependencies || {}),
    ]) {
      assert.equal(local.resolve(dependency), app.resolve(dependency), dependency);
    }
    const sources = { ...pkg.sourceFiles, "package.json": pkg.packageJsonSHA256 };
    for (const [file, digest] of Object.entries(sources)) {
      const bytes = fs.readFileSync(path.join(path.dirname(entry), file));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), digest, file);
    }
  }
}

function check(dir, manager, staged, run) {
  const env = {
    VPM_ACCESSIBILITY_INSTALL: dir,
    VPM_A11Y_JSDOM: createRequire(path.join(accessibility, "package.json")).resolve("jsdom"),
  };
  for (const [name, contract] of [
    ["vtesting-library-react", "testing-library-react"],
    ["vtesting-library-dom", "testing-library-dom"],
    ["varia-query", "aria"],
  ]) {
    installed(name, dir, path.join(__dirname, contract + "-contract.cjs"), manager, staged);
  }
  installed("vdom-accessibility-api", dir, path.join(accessibility, "contract.cjs"),
    manager, staged, { env, importFixture: "dom.ts" });
  if (manager === "npm") {
    process.stdout.write(run("node", [path.join(accessibility, "browser.cjs")], dir, env));
    process.stdout.write(run("node", [path.join(__dirname, "aria-browser.cjs")], dir, {
      VPM_LEAF_INSTALL: dir,
    }));
  }
}
module.exports = { verifyInstall, check };
