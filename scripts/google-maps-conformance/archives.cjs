"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const kind = process.argv[2];
assert.ok(["loader", "react"].includes(kind));
const scratch = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "maps-pack-")),
);
function run(bin, args, cwd = scratch) {
  try {
    return execFileSync(bin, args, {
      encoding: "utf8",
      timeout: 90000,
      cwd,
      env: {
        ...process.env,
        npm_config_cache: scratch + "/npm",
        BUN_INSTALL_CACHE_DIR: scratch + "/bun",
        VPM_MAPS_INSTALL: cwd,
      },
    });
  } catch (error) {
    console.error(error.stdout);
    throw error;
  }
}
const packages = ["vgooglemaps-js-api-loader"];
if (kind === "react") packages.push("vreact-google-maps-api");
const packagePath = (name) => path.resolve(__dirname, "../../packages", name);
try {
  const dependencies = {};
  for (const name of packages) {
    const meta = require(packagePath(name) + "/package.json");
    const [packed] = JSON.parse(
      run("npm", [
        "pack",
        packagePath(name),
        "--offline",
        "--ignore-scripts",
        "--json",
      ]),
    );
    assert.deepEqual(
      packed.files.map((f) => f.path).sort(),
      ["package.json", ...meta.files].sort(),
    );
    dependencies[name] = "file:../" + packed.filename;
  }
  if (kind === "react") {
    // Pack the pinned fixture's host and types to keep installs fully offline.
    for (const name of [
      "react",
      "react-dom",
      "scheduler",
      "@types/react",
      "csstype",
    ]) {
      const [asset] = JSON.parse(
        run("npm", [
          "pack",
          path.join(__dirname, "react/node_modules", name),
          "--ignore-scripts",
          "--offline",
          "--json",
        ]),
      );
      dependencies[name] = "file:../" + asset.filename;
    }
  }
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, "consumer-" + manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies,
        // Bun resolves nested semver ranges separately from local file pins.
        ...(manager === "bun" && kind === "react"
          ? {
              overrides: Object.fromEntries(
                ["csstype", "scheduler", "vgooglemaps-js-api-loader"].map(
                  (name) => [name, dependencies[name]],
                ),
              ),
            }
          : {}),
      }),
    );
    for (const name of packages)
      fs.copyFileSync(
        packagePath(name) + "/test/consumer.mts",
        dir + "/" + name + ".mts",
      );
    const npm = manager === "npm";
    const lock = dir + "/" + (npm ? "package-lock.json" : "bun.lock");
    let first;
    for (const phase of ["fresh", "locked"]) {
      if (first)
        fs.rmSync(dir + "/node_modules", { recursive: true, force: true });
      run(
        manager,
        [
          first && npm ? "ci" : "install",
          "--ignore-scripts",
          "--offline",
          ...(npm
            ? ["--no-audit", "--no-fund"]
            : first
              ? ["--frozen-lockfile"]
              : []),
        ],
        dir,
      );
      const actual = fs.readFileSync(lock, "utf8");
      if (first) assert.equal(actual, first);
      first = actual;
      for (const runtime of ["node", "bun"])
        run(runtime, [__dirname + "/" + kind + "-contract.cjs"], dir);
      for (const mode of ["NodeNext", "Bundler"]) {
        fs.writeFileSync(
          dir + "/tsconfig.json",
          JSON.stringify({
            compilerOptions: {
              noEmit: true,
              target: "ES2022",
              strict: true,
              module: mode === "Bundler" ? "ESNext" : mode,
              moduleResolution: mode,
              types: [],
              jsx: "react-jsx",
            },
          }),
        );
        run(
          path.resolve(__dirname, "../../node_modules/.bin/tsc"),
          ["-p", "."],
          dir,
        );
      }
      console.log(
        manager,
        phase,
        kind,
        "Node, Bun and strict consumer types passed",
      );
    }
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
