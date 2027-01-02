"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { fixture } = require("./fixture.cjs");

function run(bin, args, cwd) {
  try {
    return execFileSync(bin, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
      timeout: 90_000,
    });
  } catch (error) {
    throw new Error(String(error.stderr || error).slice(0, 1400));
  }
}

fixture("vundici-types", ({ base, tmp, prepare }) => {
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(tmp, manager);
    fs.mkdirSync(dir);
    run(
      manager,
      manager === "npm"
        ? ["pack", "--ignore-scripts", "--pack-destination", dir]
        : ["pm", "pack", "--ignore-scripts", "--destination", dir],
      base,
    );
    const archive = "vundici-types-7.24.6.tgz";
    assert.deepEqual(run("tar", ["-tzf", archive], dir).trim().split("\n").sort(), [
      "package/LICENSE",
      "package/PROVENANCE.json",
      "package/README.md",
      "package/index.d.ts",
      "package/package.json",
    ]);
    const spec = {
      private: true,
      devDependencies: { "@types/node": "24.19.5" },
      overrides: { "undici-types": "file:./" + archive },
    };
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(spec));
    const lock = path.join(dir, manager === "npm" ? "package-lock.json" : "bun.lock");
    let before;
    for (const frozen of [false, true]) {
      const modules = path.join(dir, "node_modules");
      if (frozen) fs.rmSync(modules, { recursive: true, force: true });
      run(
        manager,
        manager === "npm"
          ? [frozen ? "ci" : "install", "--ignore-scripts", "--no-audit", "--no-fund"]
          : ["install", "--ignore-scripts", ...(frozen ? ["--frozen-lockfile"] : [])],
        dir,
      );
      const content = fs.readFileSync(lock, "utf8");
      if (frozen) assert.equal(content, before);
      before = content;
      assert(!content.includes("registry.npmjs.org/undici-types/"));
      assert(!content.includes('"undici-types@7.'));
      const provider = path.join(modules, "undici-types");
      assert.equal(
        JSON.parse(fs.readFileSync(path.join(provider, "package.json"))).name,
        "vundici-types",
      );
      assert.deepEqual(
        fs.readFileSync(path.join(provider, "index.d.ts")),
        fs.readFileSync(path.join(base, "index.d.ts")),
      );
      for (const web of [false, true])
        prepare(manager, dir, web, 1, true)(web ? "Bundler" : "NodeNext");
    }
    console.log(manager, "fresh and frozen Node 24 resolution passed");
  }
});
