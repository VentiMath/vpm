"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { compile, clean, root } = require("../platform-types.cjs");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-logger-pack-"));
const source = path.join(root, "packages/vfirebase-logger");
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
    timeout: 90000,
  });
}
try {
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
  ]);
  for (const tool of ["npm", "bun"]) {
    const dir = path.join(scratch, tool);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "logging-consumer",
        private: true,
        dependencies: { "vfirebase-logger": "file:../" + meta.filename },
      }),
    );
    const flags = ["--ignore-scripts", "--offline"];
    run(dir, tool, ["install", ...flags]);
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true, force: true });
    run(dir, tool, [
      ...(tool === "bun" ? ["install", "--frozen-lockfile"] : ["ci"]),
      ...flags,
    ]);
    const pkg = path.join(dir, "node_modules/vfirebase-logger");
    assert.equal(
      require(path.join(pkg, "package.json")).dependencies,
      undefined,
    );
    const entry = path.join(pkg, "index.cjs");
    const smoke = path.join(dir, "smoke.mjs");
    fs.writeFileSync(
      smoke,
      `import {createRequire} from "node:module";
     import {Logger, setLogLevel, LogLevel} from "vfirebase-logger";
     const cjs=createRequire(import.meta.url)("vfirebase-logger");
     const client=new cjs.Logger("app");
     setLogLevel("warn");
     if(!(client instanceof Logger) || client.logLevel!==LogLevel.WARN) throw Error("split logger state");`,
    );
    for (const runtime of ["node", "bun"]) {
      run(dir, runtime, [smoke]);
      run(dir, runtime, [path.join(__dirname, "check.cjs")], {
        VLOGGER_ENTRY: entry,
      });
      run(
        dir,
        runtime,
        [
          runtime === "bun" ? "test" : "--test",
          path.join(source, "test/logger.test.cjs"),
        ],
        {
          VLOGGER_ENTRY: entry,
        },
      );
    }
    const files = ["mts", "cts"].map((ext) => {
      const file = path.join(dir, "consumer." + ext);
      fs.copyFileSync(path.join(source, "test/types.ts"), file);
      return file;
    });
    const options = {
      strict: true,
      noEmit: true,
      target: "ES2022",
      lib: ["ES2022"],
      types: [],
      skipLibCheck: false,
    };
    clean(
      compile({
        files,
        compilerOptions: {
          ...options,
          module: "NodeNext",
          moduleResolution: "NodeNext",
        },
      }),
    );
    clean(
      compile({
        files: [files[0]],
        compilerOptions: {
          ...options,
          module: "ESNext",
          moduleResolution: "Bundler",
        },
      }),
    );
    if (tool === "npm")
      console.log(
        run(dir, "node", [
          path.join(__dirname, "browser.cjs"),
          path.join(pkg, "index.mjs"),
        ]).trim(),
      );
  }
  console.log(
    "Packed vfirebase-logger passed fresh and frozen installs, shared CJS/ESM state, runtime comparisons and strict TypeScript consumers.",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
