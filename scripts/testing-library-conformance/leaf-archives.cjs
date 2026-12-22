"use strict";
// Exercise a Testing Library package and its local dependencies only through packed entry points.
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
function run(bin, args, cwd = scratch, install = cwd) {
  return execFileSync(bin, args, {
    cwd,
    timeout: 120000,
    encoding: "utf8",
    env: {
      ...process.env,
      VPM_LEAF_INSTALL: install,
      npm_config_cache: scratch + "/npm-cache",
      BUN_INSTALL_CACHE_DIR: scratch + "/bun-cache",
    },
  });
}
try {
  const dependencies = {};
  // Require local archives for the complete dependency set. No registry fallback.
  const edges = {
    "vpretty-format": ["vansi-styles"],
    "vstrip-indent": ["vmin-indent"],
    "vtesting-library-jest-dom": ["vredent"],
    vredent: ["vstrip-indent", "vindent-string"],
  };
  const inputs = new Set();
  function visit(pkg) {
    for (const dep of edges[pkg] ?? []) visit(dep);
    inputs.add(pkg);
  }
  visit(name);
  for (const entry of inputs) {
    const folder = path.join(path.dirname(source), entry);
    const [pack] = JSON.parse(
      run("npm", ["pack", "--json", "--ignore-scripts", folder]),
    );
    const meta = require(folder + "/package.json");
    assert.equal(pack.name, entry);
    assert.equal(pack.version, meta.version);
    assert.deepEqual(
      pack.files.map((f) => f.path).sort(),
      [...meta.files, "package.json"].sort(),
    );
    const expected = {};
    for (const dep of edges[entry] ?? []) {
      expected[dep] = require(
        path.join(path.dirname(folder), dep, "package.json"),
      ).version;
    }
    assert.deepEqual(
      {
        ...meta.dependencies,
        ...meta.optionalDependencies,
        ...meta.peerDependencies,
      },
      expected,
    );
    dependencies[entry] = "file:../" + pack.filename;
    console.log(entry, pack.size, "bytes");
  }
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    const npm = manager === "npm",
      lock = dir + (npm ? "/package-lock.json" : "/bun.lock");
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies,
        // A direct local tarball alone does not resolve the nested semver
        // request on Bun with an empty cache. Pin that edge offline as well.
        overrides:
          !npm && inputs.size > 1
            ? Object.fromEntries(
                Object.entries(dependencies).filter(([pkg]) => pkg !== name),
              )
            : undefined,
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
    if (name === "vtesting-library-jest-dom") {
      run("bun", ["test", "./probes/jest-bun.test.cjs"], __dirname, dir);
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
      "fresh and locked installs, both runtimes and strict types passed",
    );
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
