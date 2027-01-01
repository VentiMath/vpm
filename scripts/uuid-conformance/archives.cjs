"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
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
      require("./installed.cjs")(
        dir,
        manager,
        (cmd, args, cwd) => run(cwd, cmd, ...args),
        true,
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
