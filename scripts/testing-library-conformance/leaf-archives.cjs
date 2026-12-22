"use strict";
// Exercise a zero-dependency Testing Library helper only through packed entry points.
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { compile, clean } = require("../platform-types.cjs");
const name = process.argv[2];
assert.match(name, /^v[a-z][a-z-]+$/);
const source = path.resolve(__dirname, "../../packages", name);
const control = path.resolve(process.argv[3]);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), name + "-"));
function run(bin, args, cwd = scratch) {
  return execFileSync(bin, args, {
    cwd,
    timeout: 120000,
    encoding: "utf8",
    env: {
      ...process.env,
      VPM_LEAF_INSTALL: cwd,
      npm_config_cache: scratch + "/npm-cache",
      BUN_INSTALL_CACHE_DIR: scratch + "/bun-cache",
    },
  });
}
try {
  const [pack] = JSON.parse(
    run("npm", ["pack", "--json", "--ignore-scripts", source]),
  );
  assert.equal(pack.name, name);
  const meta = require(source + "/package.json");
  assert.deepEqual(
    pack.files.map((f) => f.path).sort(),
    [...meta.files, "package.json"].sort(),
  );
  assert.deepEqual(
    {
      ...meta.dependencies,
      ...meta.optionalDependencies,
      ...meta.peerDependencies,
    },
    {},
  );
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    const npm = manager === "npm",
      lock = dir + (npm ? "/package-lock.json" : "/bun.lock");
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies: { [name]: "file:../" + pack.filename },
      }),
    );
    const flags = [
      "--offline",
      "--ignore-scripts",
      ...(npm ? ["--no-audit", "--no-fund"] : []),
    ];
    run(manager, ["install", ...flags], dir);
    const before = fs.readFileSync(lock);
    run(
      manager,
      [...(npm ? ["ci"] : ["install", "--frozen-lockfile"]), ...flags],
      dir,
    );
    assert.deepEqual(before, fs.readFileSync(lock));
    const tests = fs
      .readdirSync(source + "/test")
      .filter((f) => f.endsWith(".test.cjs"));
    assert(tests.length > 0);
    for (const file of tests)
      fs.copyFileSync(source + "/test/" + file, dir + "/" + file);
    for (const runtime of ["node", "bun"]) {
      run(
        runtime,
        [runtime === "node" ? "--test" : "test", ...tests.map((f) => "./" + f)],
        dir,
      );
      process.stdout.write(run(runtime, [control], dir));
    }
    fs.copyFileSync(source + "/test/types.ts", dir + "/require.cts");
    fs.copyFileSync(source + "/test/import.mts", dir + "/import.mts");
    for (const mode of ["NodeNext", "Bundler"]) {
      clean(
        compile({
          compilerOptions: {
            strict: true,
            noEmit: true,
            skipLibCheck: false,
            types: [],
            target: "ES2022",
            lib: ["ES2022"],
            module: mode === "NodeNext" ? mode : "ESNext",
            moduleResolution: mode,
          },
          files:
            mode === "NodeNext"
              ? [dir + "/import.mts", dir + "/require.cts"]
              : [dir + "/import.mts"],
        }),
      );
    }
    console.log(
      name,
      manager,
      pack.size,
      "bytes, fresh and locked installs, both runtimes and strict types passed",
    );
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
