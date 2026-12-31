"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const kit = require("./starter-release.cjs");
const [starter] =
  require("../release-verification/2026-12-30-vtiptap-starter-kit-r2.json").releases;
const [host] =
  require("../release-verification/2026-12-30-vtiptap-react.json").releases;
const name = "vtiptap-extension-list";

function inspect(dir, item) {
  // Resolve through the kit. A second, patched copy at the root alone would
  // leave the editor importing the original package.
  const root = createRequire(path.join(dir, "package.json"));
  const fromKit = createRequire(root.resolve(starter.package));
  const installed = fromKit.resolve(name);
  assert.equal(installed, root.resolve(name));
  for (const [file, sha] of Object.entries({
    ...item.sourceFiles,
    "package.json": item.packageJsonSHA256,
  })) {
    const bytes = fs.readFileSync(path.join(path.dirname(installed), file));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), sha, file);
  }
  const original = starter.helpers.find((p) => p.package === name);
  const oldRequest = JSON.parse(
    fs.readFileSync(root.resolve(starter.package + "/package.json")),
  ).dependencies[name];
  assert.equal(oldRequest, original.url);
  assert.notEqual(oldRequest, item.url);
  for (const subpath of ["state", "model", "view", "gapcursor"]) {
    assert.equal(
      fromKit("@tiptap/pm/" + subpath),
      root("vtiptap-pm/" + subpath),
    );
  }
}

function check({ dir, manager, manifest, consumer, local, published, run }) {
  const npm = manager === "npm";
  const pm = host.helpers.find((p) => p.package === "vtiptap-pm").url;
  const dependencies = {
    "@tiptap/core": "3.35.3",
    react: "19.3.1",
    "react-dom": "19.3.1",
    [starter.package]: starter.url,
    [host.package]: host.url,
    "vtiptap-pm": pm,
  };
  const overrides = published ? { ...consumer.overrides } : { ...local };
  if (npm) dependencies["@tiptap/pm"] = pm;
  else overrides["@tiptap/pm"] = pm;
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ private: true, dependencies, overrides }),
  );
  const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
  const flags = [
    "--ignore-scripts",
    ...(npm ? ["--no-audit", "--no-fund"] : []),
  ];
  run(manager, ["install", ...flags], dir);
  inspect(dir, manifest.packages[0]);
  const frozen = fs.readFileSync(lock);
  fs.rmSync(path.join(dir, "node_modules"), { recursive: true });
  run(
    manager,
    npm ? ["ci", ...flags] : ["install", "--frozen-lockfile", ...flags],
    dir,
  );
  assert.deepEqual(fs.readFileSync(lock), frozen);
  inspect(dir, manifest.packages[0]);
  kit.check(dir, manager, run, kit.forTag(starter.tag));
}
module.exports = { check };
