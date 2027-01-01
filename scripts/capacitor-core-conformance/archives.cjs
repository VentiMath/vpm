"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { root } = require("../platform-types.cjs");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-capacitor-pack-"));
const packages = ["vcapacitor-core", "vcapacitor-app"];
function run(cwd, bin, args, extra = {}) {
  return execFileSync(bin, args, {
    cwd,
    env: {
      ...process.env,
      ...extra,
      npm_config_cache: path.join(scratch, "npm-cache"),
      BUN_INSTALL_CACHE_DIR: path.join(scratch, "bun-cache"),
    },
    encoding: "utf8",
    timeout: 180000,
  });
}
function pack(name) {
  const source = path.join(root, "packages", name);
  const [meta] = JSON.parse(
    run(scratch, "npm", [
      "pack",
      source,
      "--ignore-scripts",
      "--json",
      "--offline",
    ]),
  );
  assert.deepEqual(meta.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.cjs",
    "index.d.cts",
    "index.d.mts",
    "index.mjs",
    "package.json",
    ...(name === "vcapacitor-core" ? ["web.cjs"] : []),
  ]);
  return [name, "file:../" + meta.filename];
}
try {
  const dependencies = Object.fromEntries(packages.map(pack));
  for (const tool of ["npm", "bun"]) {
    const dir = path.join(scratch, tool);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "mobile-consumer",
        private: true,
        dependencies,
        // Bun needs the transitive core pin redirected to the same offline tarball.
        ...(tool === "bun"
          ? {
              overrides: { "vcapacitor-core": dependencies["vcapacitor-core"] },
            }
          : {}),
      }),
    );
    const flags = ["--ignore-scripts", "--offline"];
    run(dir, tool, ["install", ...flags]);
    const lock = path.join(dir, tool === "npm" ? "package-lock.json" : "bun.lock");
    const fresh = fs.readFileSync(lock);
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true, force: true });
    run(dir, tool, [
      ...(tool === "bun" ? ["install", "--frozen-lockfile"] : ["ci"]),
      ...flags,
    ]);
    assert.deepEqual(fs.readFileSync(lock), fresh);
    const app = path.join(dir, "node_modules/vcapacitor-app");
    const pkg = path.join(dir, "node_modules/vcapacitor-core");
    assert.equal(
      require(path.join(app, "package.json")).dependencies["vcapacitor-core"],
      require(path.join(pkg, "package.json")).version,
    );
    require("./installed.cjs")(
      fs.realpathSync(dir), tool,
      (command, args, cwd, env) => run(cwd, command, args, env),
      tool !== "npm",
    );
  }
  console.log(
    "Packed vcapacitor-core and vcapacitor-app passed fresh and frozen installs, shared CJS/ESM state, runtime comparisons and strict TypeScript consumers.",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
