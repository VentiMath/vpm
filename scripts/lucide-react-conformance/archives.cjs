"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const stage = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-line-icons-"));
const run = (bin, args, cwd = stage, env = {}) =>
  execFileSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 180000,
    env: {
      ...process.env,
      ...env,
      npm_config_cache: stage + "/npm-cache",
      BUN_INSTALL_CACHE_DIR: stage + "/bun-cache",
    },
  });
try {
  const root = path.resolve(__dirname, "../../packages/vlucide-react");
  const [archive] = JSON.parse(
    run("npm", ["pack", root, "--ignore-scripts", "--json"]),
  );
  assert.equal(archive.name, "vlucide-react");
  assert.equal(
    archive.files.filter((f) => f.path.startsWith("icons/")).length,
    77,
  );
  assert.ok(
    archive.files.every((f) => !/^(bench|test|node_modules)\//.test(f.path)),
  );
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(stage, manager);
    fs.mkdirSync(dir);
    const deps = require("./package.json").dependencies;
    const dependencies = {
      "vlucide-react": "file:" + stage + "/" + archive.filename,
    };
    for (const name of ["react", "react-dom", "@types/react", "csstype"])
      dependencies[name] = deps[name];
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({ type: "module", private: true, dependencies }),
    );
    const flags =
      manager === "npm"
        ? ["--no-audit", "--no-fund", "--ignore-scripts"]
        : ["--ignore-scripts"];
    run(manager, ["install", ...flags], dir);
    const lock = path.join(
      dir,
      manager === "npm" ? "package-lock.json" : "bun.lock",
    );
    const frozen = fs.readFileSync(lock);
    run(
      manager,
      manager === "npm"
        ? ["ci", ...flags]
        : ["install", "--frozen-lockfile", ...flags],
      dir,
    );
    assert.deepEqual(fs.readFileSync(lock), frozen);
    require("./installed.cjs")(fs.realpathSync(dir), manager, run);
    console.log(
      manager,
      "fresh and frozen installs and strict TypeScript passed",
      archive.size,
      "bytes",
    );
  }
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
