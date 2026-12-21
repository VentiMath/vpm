"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { clean, compile } = require("../platform-types.cjs");
const stage = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-deprecation-"));
const run = (bin, args, cwd = stage, env = {}) =>
  execFileSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      npm_config_cache: path.join(stage, "npm-cache"),
      BUN_INSTALL_CACHE_DIR: path.join(stage, "bun-cache"),
      ...env,
    },
  });

async function main() {
  const root = path.resolve(__dirname, "../../packages/vutil-deprecate");
  const [packed] = JSON.parse(
    run("npm", ["pack", root, "--ignore-scripts", "--json"]),
  );
  assert.equal(packed.name, "vutil-deprecate");
  assert.deepEqual(packed.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "browser.cjs",
    "index.d.cts",
    "node.cjs",
    "package.json",
  ]);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(stage, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        type: "module",
        dependencies: { "vutil-deprecate": "file:../" + packed.filename },
      }),
    );
    const flags =
      manager === "npm"
        ? ["--ignore-scripts", "--no-audit", "--no-fund", "--offline"]
        : ["--ignore-scripts", "--offline"];
    run(manager, ["install", ...flags], dir);
    const lock = path.join(
      dir,
      manager === "npm" ? "package-lock.json" : "bun.lock",
    );
    const before = fs.readFileSync(lock);
    run(
      manager,
      manager === "npm"
        ? ["ci", ...flags]
        : ["install", "--frozen-lockfile", ...flags],
      dir,
    );
    assert.deepEqual(fs.readFileSync(lock), before);
    fs.writeFileSync(
      dir + "/check.mjs",
      [
        'import assert from "node:assert/strict";',
        'import {createRequire} from "node:module";',
        'import {deprecate} from "node:util";',
        'import wrap from "vutil-deprecate";',
        'import web from "vutil-deprecate/browser";',
        "const require=createRequire(import.meta.url);",
        'assert.equal(wrap,deprecate);assert.equal(wrap,require("vutil-deprecate/node"));',
        'assert.equal(web,require("vutil-deprecate/browser"));assert.notEqual(wrap,web);',
      ].join("\n"),
    );
    for (const runtime of ["node", "bun"]) run(runtime, ["check.mjs"], dir);
    fs.copyFileSync(root + "/test/types.ts", dir + "/consumer.cts");
    fs.writeFileSync(
      dir + "/consumer.mts",
      'import deprecate from "vutil-deprecate"; const old = deprecate((x:number)=>x+1,"old"); const n:number=old(1);',
    );
    for (const mode of ["NodeNext", "Bundler"])
      clean(
        compile({
          compilerOptions: {
            strict: true,
            noEmit: true,
            types: [],
            target: "ES2022",
            lib: ["ES2022"],
            module: mode === "NodeNext" ? "NodeNext" : "ESNext",
            moduleResolution: mode,
          },
          files: [
            dir + "/consumer.mts",
            ...(mode === "NodeNext" ? [dir + "/consumer.cts"] : []),
          ],
        }),
      );
    console.log(
      manager,
      "fresh and locked packages, ESM, CommonJS and strict types passed",
    );
    if (manager === "npm") {
      process.stdout.write(
        run("node", [__dirname + "/contract.cjs"], dir, {
          VPM_WARNING_INSTALL: dir,
        }),
      );
      await require("./browser.cjs")(dir);
    }
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(stage, { recursive: true, force: true }));
