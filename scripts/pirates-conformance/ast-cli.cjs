"use strict";
// Run the installed CLI's own codemod tests with the real Recast and
// jscodeshift callers. Only the test runner and ast-types binding vary.
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const src = path.join(__dirname, "ast-control", "node_modules");
function isolated(side, run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-codemods-"));
  try {
    const dest = path.join(dir, "node_modules");
    fs.mkdirSync(dest);
    for (const name of fs.readdirSync(src)) {
      if (name.startsWith(".") || name === "ast-types" || name === "vitest")
        continue;
      if (name === "recast" || name === "jscodeshift")
        fs.cpSync(path.join(src, name), path.join(dest, name), {
          recursive: true,
        });
      else fs.symlinkSync(path.join(src, name), path.join(dest, name), "dir");
    }
    const fresh = createRequire(path.join(dir, "package.json"));
    const entry =
      side === "upstream"
        ? path.join(src, "ast-types")
        : process.env.VPM_LEAF_INSTALL
          ? createRequire(
              path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
            ).resolve("vast-types")
          : path.resolve(__dirname, "../../packages/vast-types");
    fs.mkdirSync(path.join(dest, "ast-types"));
    fs.writeFileSync(
      path.join(dest, "ast-types", "index.js"),
      "module.exports=require(" + JSON.stringify(entry) + ");",
    );
    assert.equal(fresh("recast").types.NodePath, require(entry).NodePath);
    return run(dir, fresh);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function suites(side) {
  return isolated(side, (dir) => {
    fs.cpSync(path.join(src, "@astryxdesign/cli/src"), path.join(dir, "src"), {
      recursive: true,
    });
    fs.mkdirSync(path.join(dir, "node_modules/vitest"));
    fs.writeFileSync(
      path.join(dir, "node_modules/vitest/index.js"),
      'export * from "bun:test";',
    );
    const result = require("node:child_process").spawnSync(
      "bun",
      ["test", "./src/codemods/"],
      {
        cwd: dir,
        encoding: "utf8",
        timeout: 90000,
        maxBuffer: 8 * 1024 * 1024,
      },
    );
    if (result.status !== 0) {
      console.error(result.stdout, result.stderr);
      throw Error("codemod suite failed: " + side);
    }
    const summary = result.stderr.match(/(\d+) pass\b/);
    if (!summary) throw Error(result.stderr.slice(-300));
    console.log(side, result.stderr.split("\n").slice(-6).join(" "));
    assert.equal(Number(summary[1]), 491);
    return Number(summary[1]);
  });
}
if (require.main === module) suites(process.argv[2]);
module.exports = { isolated, suites };
