"use strict";
const a = require("node:assert/strict"),
  { execFileSync } = require("node:child_process"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const scratch = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "vpm-charts-")),
);
const packages = path.resolve(__dirname, "../../packages");
function run(cmd, args, cwd = scratch, env = {}) {
  return execFileSync(cmd, args, {
    cwd,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      ...env,
      VPM_CHART_INSTALL: cwd,
      npm_config_cache: path.join(scratch, ".npm"),
      BUN_INSTALL_CACHE_DIR: path.join(scratch, ".bun"),
    },
  });
}
const packed = new Map();
function pack(folder) {
  if (!packed.has(folder)) {
    const [info] = JSON.parse(
      run("npm", ["pack", "--ignore-scripts", "--silent", "--json", folder]),
    );
    if (folder.startsWith(packages + "/")) {
      const manifest = require(folder + "/package.json");
      a.deepEqual(
        info.files.map((f) => f.path).sort(),
        [...manifest.files, "package.json"].sort(),
      );
      a.equal(info.name, manifest.name);
      a.equal(info.version, manifest.version);
    }
    packed.set(folder, "file:../" + info.filename);
  }
  return packed.get(folder);
}
try {
  for (const current of [false, true]) {
    const engine = current ? "current/node_modules" : "node_modules";
    const dependencies = {};
    function add(folder) {
      const metadata = require(folder + "/package.json");
      if (dependencies[metadata.name]) return;
      dependencies[metadata.name] = pack(folder);
      for (const dep of Object.keys(metadata.dependencies || {}))
        add(path.join(__dirname, engine, dep));
    }
    for (const name of [
      "vreact-apexcharts",
      "vreact-fast-compare",
      "vprop-types",
    ])
      dependencies[name] = pack(path.join(packages, name));
    for (const name of [
      "react",
      "react-dom",
      "@types/react",
      "@types/react-dom",
      "scheduler",
      "csstype",
    ])
      dependencies[name] = pack(path.join(__dirname, "node_modules", name));
    add(path.join(__dirname, engine, "apexcharts"));
    for (const manager of ["npm", "bun"]) {
      const app = path.join(scratch, manager + (current ? "-current" : "-app"));
      fs.mkdirSync(app);
      fs.writeFileSync(
        app + "/package.json",
        JSON.stringify({
          name: "check",
          private: true,
          dependencies,
          overrides: manager === "bun" ? dependencies : undefined,
        }),
      );
      const flags = [
        "--ignore-scripts",
        "--offline",
        ...(manager === "npm" ? ["--no-audit", "--no-fund"] : []),
      ];
      run(manager, ["install", ...flags], app);
      const lock =
        app + (manager === "npm" ? "/package-lock.json" : "/bun.lock");
      const snapshot = fs.readFileSync(lock);
      run(
        manager,
        [
          ...(manager === "npm" ? ["ci"] : ["install", "--frozen-lockfile"]),
          ...flags,
        ],
        app,
      );
      a.deepEqual(fs.readFileSync(lock), snapshot);
      require("./installed.cjs")(app, manager, run);
    }
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
