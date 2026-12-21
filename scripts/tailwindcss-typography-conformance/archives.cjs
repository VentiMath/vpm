"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { compile, clean } = require("../platform-types.cjs");

const root = path.resolve(__dirname, "../../packages/vtailwindcss-typography");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-typography-"));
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

async function verify() {
  const [archive] = JSON.parse(
    run("npm", ["pack", root, "--json", "--ignore-scripts"], scratch),
  );
  assert.equal(archive.name, "vtailwindcss-typography");
  assert.deepEqual(archive.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.cjs",
    "index.d.cts",
    "layout.cjs",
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
        dependencies: { [archive.name]: "file:../" + archive.filename },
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
    const modules = path.join(dir, "node_modules");
    const meta = JSON.parse(
      fs.readFileSync(path.join(modules, archive.name, "package.json")),
    );
    assert.deepEqual(
      {
        ...meta.dependencies,
        ...meta.optionalDependencies,
        ...meta.peerDependencies,
      },
      {},
    );
    fs.copyFileSync(root + "/test/layout.test.cjs", dir + "/layout.test.cjs");
    for (const runtime of ["node", "bun"]) {
      run(
        runtime,
        [runtime === "node" ? "--test" : "test", "./layout.test.cjs"],
        dir,
      );
      process.stdout.write(
        run(runtime, [__dirname + "/contract.cjs"], dir, {
          VPM_TYPOGRAPHY_INSTALL: dir,
        }),
      );
    }

    // First check a standalone consumer, then add the actual Tailwind host.
    fs.copyFileSync(root + "/test/types.ts", dir + "/consumer.cts");
    clean(
      compile({
        compilerOptions: {
          strict: true,
          noEmit: true,
          types: [],
          target: "ES2022",
          lib: ["ES2022"],
          module: "NodeNext",
        },
        files: [dir + "/consumer.cts"],
      }),
    );
    fs.symlinkSync(
      path.join(__dirname, "node_modules/tailwindcss"),
      modules + "/tailwindcss",
      "dir",
    );
    fs.writeFileSync(
      dir + "/consumer.mts",
      'import typography from "vtailwindcss-typography"; import type {Config} from "tailwindcss"; const site: Config = {plugins:[typography]};',
    );
    for (const mode of ["NodeNext", "Bundler"]) {
      clean(
        compile({
          compilerOptions: {
            strict: true,
            noEmit: true,
            types: [],
            target: "ES2022",
            lib: ["ES2022", "DOM"],
            module: mode === "Bundler" ? "ESNext" : "NodeNext",
            moduleResolution: mode,
          },
          files: [dir + "/consumer.mts"],
        }),
      );
    }
    console.log(
      manager,
      archive.size,
      "bytes, fresh and locked installs, both runtimes and strict types passed",
    );
    if (manager === "npm") {
      process.stdout.write(
        run("node", [__dirname + "/browser.cjs"], dir, {
          VPM_TYPOGRAPHY_INSTALL: dir,
        }),
      );
      if (process.env.VPM_STYLES_ROOT) {
        fs.unlinkSync(modules + "/tailwindcss");
        await require("./application.cjs")(process.env.VPM_STYLES_ROOT, dir);
      }
    }
  }
}
verify()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(scratch, { recursive: true, force: true }));
