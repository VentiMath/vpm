"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { createRequire } = require("node:module");
const { compile, clean } = require("../platform-types.cjs");
const {
  target,
  controls,
  prepare,
  project,
  verifyResolution,
} = require("./type-project.cjs");
const name = "vinquirer-type";
const manager = process.argv[2];
assert.ok(["npm", "bun"].includes(manager), "use npm or bun");
const work = fs.mkdtempSync(
  path.join(fs.realpathSync(os.tmpdir()), "vpm-inquirer-types-"),
);
const installed = path.join(work, "node_modules", name);
function run(command, args) {
  return execFileSync(command, args, {
    cwd: work,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      npm_config_cache: path.join(work, "cache"),
      BUN_INSTALL_CACHE_DIR: path.join(work, "bun-cache"),
    },
  });
}

function check() {
  const metadata = require(path.join(installed, "package.json"));
  assert.equal(metadata.name, name);
  assert.equal(
    metadata.version,
    require(path.join(controls, "type/package.json")).version,
  );
  assert.deepEqual(metadata.dependencies, {});
  assert.throws(
    () => createRequire(path.join(work, "package.json")).resolve(name),
    { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" },
  );
  for (const mode of ["application", "bundler", "node"]) {
    const direct = compile(project(work, mode, ["types.ts"]));
    clean(direct);
    assert.ok(direct.files.includes(path.join(installed, "index.d.ts")));
    const files = ["consumer.mts", "errors.mts"];
    if (mode === "node") files.push("consumer.cts", "errors.cts");
    for (const source of [null, installed]) {
      const valid = compile(project(work, mode, files, source));
      clean(valid);
      verifyResolution(valid.files, mode, source);
      const bad = compile(project(work, mode, ["formatters.mts"], source));
      if (source) {
        assert.deepEqual(
          bad.diagnostics,
          [2322, 2322, 2322],
          bad.output.slice(0, 700),
        );
        assert.ok(bad.files.includes(path.join(installed, "index.d.ts")));
      } else clean(bad);
    }
  }
  // A string in place of a callback compiles under the reference but fails at use.
  const { makeTheme } = require(path.join(controls, "core"));
  const theme = makeTheme({ style: { answer: "Yes" } });
  assert.throws(() => theme.style.answer("No"), TypeError);
}

try {
  const [pack] = JSON.parse(
    run("npm", ["pack", "--json", "--ignore-scripts", target]),
  );
  assert.deepEqual(pack.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.d.ts",
    "package.json",
    "portable.d.ts",
  ]);
  const manifest = {
    private: true,
    devDependencies: { [name]: "file:./" + pack.filename },
  };
  fs.writeFileSync(path.join(work, "package.json"), JSON.stringify(manifest));
  const npm = manager === "npm",
    flags = [
      "--offline",
      "--ignore-scripts",
      ...(npm ? ["--no-audit", "--no-fund"] : []),
    ];
  run(manager, ["install", ...flags]);
  const lock = path.join(work, npm ? "package-lock.json" : "bun.lock");
  const before = fs.readFileSync(lock);
  fs.rmSync(path.join(work, "node_modules"), { recursive: true, force: true });
  run(manager, [
    ...(npm ? ["ci"] : ["install", "--frozen-lockfile"]),
    ...flags,
  ]);
  assert.deepEqual(fs.readFileSync(lock), before);
  prepare(work);
  check();
  console.log(
    name,
    manager,
    pack.size,
    "archive bytes. Fresh and frozen install, direct usage, real ESM and CJS callers, application flags and strict checks passed.",
  );
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
