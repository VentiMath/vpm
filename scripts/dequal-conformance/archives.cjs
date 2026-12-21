"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { compile, clean } = require("../platform-types.cjs");

const root = path.resolve(__dirname, "../../packages/vdequal");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-dequal-"));
function run(bin, args, cwd, env) {
  return execFileSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      npm_config_cache: scratch + "/cache",
      BUN_INSTALL_CACHE_DIR: scratch + "/bun-cache",
      ...env,
    },
  });
}
try {
  const [pkg] = JSON.parse(
    run("npm", ["pack", root, "--json", "--ignore-scripts"], scratch),
  );
  assert.equal(pkg.name, "vdequal");
  assert.deepEqual(pkg.files.map((file) => file.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "compare.cjs",
    "index.cjs",
    "index.d.cts",
    "lite.cjs",
    "package.json",
  ]);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        type: "module",
        dependencies: { [pkg.name]: "file:../" + pkg.filename },
      }),
    );
    const flags = ["--offline", "--ignore-scripts"];
    if (manager === "npm") flags.push("--no-audit", "--no-fund");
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
    const meta = JSON.parse(
      fs.readFileSync(path.join(dir, "node_modules", pkg.name, "package.json")),
    );
    assert.deepEqual(
      {
        ...meta.dependencies,
        ...meta.optionalDependencies,
        ...meta.peerDependencies,
      },
      {},
    );
    fs.copyFileSync(root + "/test/values.test.cjs", dir + "/values.test.cjs");
    for (const runtime of ["node", "bun"]) {
      run(
        runtime,
        [runtime === "node" ? "--test" : "test", "./values.test.cjs"],
        dir,
      );
    }
    fs.copyFileSync(root + "/test/types.ts", dir + "/consumer.cts");
    fs.writeFileSync(
      dir + "/consumer.mts",
      'import {dequal} from "vdequal"; import {dequal as lite} from "vdequal/lite"; const ok:boolean = lite({}, {}) && dequal(new Set(),new Set());',
    );
    for (const mode of ["NodeNext", "Bundler"]) {
      clean(
        compile({
          compilerOptions: {
            strict: true,
            noEmit: true,
            skipLibCheck: false,
            target: "ES2022",
            types: [],
            lib: ["ES2022"],
            module: mode === "Bundler" ? "ESNext" : "NodeNext",
            moduleResolution: mode,
          },
          files:
            mode === "Bundler"
              ? [dir + "/consumer.mts"]
              : [dir + "/consumer.cts", dir + "/consumer.mts"],
        }),
      );
    }
    console.log(
      manager,
      pkg.size,
      "bytes, fresh and locked installs, both runtimes and strict types passed",
    );
    for (const runtime of ["node", "bun"]) {
      process.stdout.write(
        run(runtime, [__dirname + "/contract.cjs"], dir, {
          VPM_DEQUAL_INSTALL: dir,
        }),
      );
    }
    if (manager === "npm") {
      process.stdout.write(
        run("node", [__dirname + "/browser.cjs"], dir, {
          VPM_DEQUAL_INSTALL: dir,
        }),
      );
    }
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
