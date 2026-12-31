"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { compile, clean } = require("../platform-types.cjs");
const browser = require("./browser.cjs");
async function verify() {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vuuid-packed-"));
  const root = path.resolve(__dirname, "../../packages/vuuid");
  const run = (cwd, cmd, ...args) =>
    execFileSync(cmd, args, {
      cwd,
      encoding: "utf8",
      timeout: 120000,
      env: {
        ...process.env,
        npm_config_cache: path.join(scratch, "npm-cache"),
        BUN_INSTALL_CACHE_DIR: path.join(scratch, "bun-cache"),
      },
    });
  try {
    const [pack] = JSON.parse(
      run(scratch, "npm", "pack", "--ignore-scripts", "--json", root),
    );
    for (const file of pack.files)
      assert.doesNotMatch(file.path, /^(test|bench|node_modules)\//);
    const consumers = [];
    for (const manager of ["npm", "bun"]) {
      const dir = path.join(scratch, manager);
      consumers.push(dir);
      fs.mkdirSync(dir);
      const manifest = {
        private: true,
        type: "module",
        dependencies: { vuuid: "file:../" + pack.filename },
      };
      fs.writeFileSync(
        path.join(dir, "package.json"),
        JSON.stringify(manifest),
      );
      const npm = manager === "npm";
      const flags = npm
        ? ["--ignore-scripts", "--no-fund", "--no-audit"]
        : ["--ignore-scripts"];
      const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
      run(dir, manager, "install", ...flags);
      const original = fs.readFileSync(lock);
      fs.rmSync(path.join(dir, "node_modules"), {
        recursive: true,
        force: true,
      });
      run(
        dir,
        manager,
        ...(npm ? ["ci"] : ["install", "--frozen-lockfile"]),
        ...flags,
      );
      assert.deepEqual(fs.readFileSync(lock), original);
      const installed = path.join(dir, "node_modules/vuuid");
      for (const file of pack.files)
        assert.deepEqual(
          fs.readFileSync(path.join(installed, file.path)),
          fs.readFileSync(path.join(root, file.path)),
          file.path,
        );
      fs.writeFileSync(
        path.join(dir, "check.mjs"),
        `
       import assert from "node:assert/strict";
       import {createRequire} from "node:module";
       import {v4} from "vuuid/v4";
       import * as uuid from "vuuid";
       const require=createRequire(import.meta.url);
       assert.equal(v4,require("vuuid/v4").v4);
       assert.equal(v4,uuid.v4);
       assert.equal(uuid.version(v4()),4);
       assert.equal(uuid.version(uuid.v1()),1);
       assert.equal(uuid.v5("python.org",uuid.v5.DNS),"886313e1-3b8a-5372-9b90-0c9aee199e5d");
     `,
      );
      for (const runtime of ["node", "bun"]) run(dir, runtime, "check.mjs");
      for (const ext of ["mts", "cts"])
        fs.copyFileSync(
          path.join(__dirname, "consumer.ts"),
          path.join(dir, "consumer." + ext),
        );
      for (const bundler of [false, true])
        clean(
          compile({
            compilerOptions: {
              strict: true,
              noEmit: true,
              skipLibCheck: false,
              target: "ES2022",
              lib: ["ES2022"],
              types: [],
              module: bundler ? "ESNext" : "NodeNext",
              moduleResolution: bundler ? "Bundler" : "NodeNext",
            },
            files: (bundler ? ["mts"] : ["mts", "cts"]).map((ext) =>
              path.join(dir, "consumer." + ext),
            ),
          }),
        );
    }
    await browser(consumers);
    console.log(
      "Fresh/frozen npm and Bun archive checks, ESM, CJS and TS7 passed.",
    );
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
