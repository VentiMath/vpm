"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { root, clean, compile } = require("../platform-types.cjs");
const subjects = process.argv.slice(2);
assert.ok(subjects.length > 0);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-client-"));
function run(cwd, command, args, extra = {}) {
  return execFileSync(command, args, {
    cwd,
    timeout: 90000,
    encoding: "utf8",
    env: {
      ...process.env,
      ...extra,
      npm_config_cache: path.join(scratch, "npm-cache"),
      BUN_INSTALL_CACHE_DIR: path.join(scratch, "bun-cache"),
    },
  });
}
const packageName = (name) => (name === "idb" ? "vidb" : "vfirebase-" + name);
const source = (name) => path.join(root, "packages", packageName(name));
try {
  const dependencies = {};
  const closure = new Set(["logger", ...subjects]);
  if (closure.has("app-compat")) closure.add("app");
  if (closure.has("app"))
    for (const name of ["idb", "util", "component"]) closure.add(name);
  for (const name of closure) {
    const manifest = require(path.join(source(name), "package.json"));
    assert.equal(manifest.name, packageName(name));
    const file = manifest.name + "-" + manifest.version + ".tgz";
    run(source(name), "bun", [
      "pm",
      "pack",
      "--ignore-scripts",
      "--destination",
      scratch,
      "--quiet",
    ]);
    const entries = run(scratch, "tar", ["-tzf", file]).trim().split("\n");
    for (const entry of entries)
      assert.match(
        entry,
        /^package\/(LICENSE|README.md|PROVENANCE.json|package.json|[\w.-]+\.[mc][jt]s)$/,
      );
    dependencies[manifest.name] = "file:../" + file;
  }
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "client-consumer",
        private: true,
        dependencies,
        // Bun resolves transitive version ranges independently of the root
        // tarballs. Keep every VPM dependency on the exact local build.
        ...(manager === "bun" ? { overrides: dependencies } : {}),
      }),
    );
    const flags = ["--ignore-scripts", "--offline"];
    run(dir, manager, ["install", ...flags]);
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true, force: true });
    run(dir, manager, [
      ...(manager === "npm" ? ["ci"] : ["install", "--frozen-lockfile"]),
      ...flags,
    ]);
    const folder = (name) => path.join(dir, "node_modules", packageName(name));
    const files = [];
    for (const name of subjects) {
      const input = path.join(source(name), "test");
      const shipped = require(path.join(folder(name), "package.json"));
      const expected = require(path.join(source(name), "package.json"));
      assert.deepEqual(
        Object.keys(shipped.dependencies ?? {}),
        Object.keys(expected.dependencies ?? {}),
      );
      for (const [key, version] of Object.entries(shipped.dependencies ?? {})) {
        assert.ok(Object.hasOwn(dependencies, key), key);
        assert.equal(
          version,
          require(path.join(dir, "node_modules", key, "package.json")).version,
        );
      }
      const module = "vfirebase-" + name;
      fs.writeFileSync(
        path.join(dir, "load.mjs"),
        `import {createRequire} from "node:module";
      import * as api from "${module}";
      const cjs=createRequire(import.meta.url)("${module}");
      if ("${name}"==="auth") {
        const esm=await import("vfirebase-auth/browser");
        const browser=createRequire(import.meta.url)("vfirebase-auth/browser");
        for (const key of ["renderGoogleButton","prepareAppleSignIn"]) {
          if (typeof browser[key]!=="function" || browser[key]!==esm[key]) throw Error("split browser entry");
        }
      }
      if("${name}"==="app-compat") {
        if(api.default!==cjs || cjs.default!==cjs)throw Error("split Firebase namespace");
      } else for (const key of Object.keys(cjs)) if(api[key]!==cjs[key]) throw Error(key+" disagrees across formats");`,
      );
      for (const runner of ["node", "bun"]) {
        const env =
          name === "auth"
            ? {
                VAUTH_ENTRY: path.join(folder(name), "index.cjs"),
                VAUTH_CALLBACK: path.join(folder(name), "callback.cjs"),
              }
            : { VCLIENT_ENTRY: path.join(folder(name), "index.cjs") };
        run(dir, runner, ["load.mjs"]);
        run(dir, runner, [path.join(__dirname, name + ".cjs")], env);
        if (name === "app")
          run(dir, runner, [path.join(__dirname, "storage.cjs")], env);
        run(
          dir,
          runner,
          [
            runner === "node" ? "--test" : "test",
            path.join(input, name + ".test.cjs"),
          ],
          env,
        );
      }
      for (const ext of ["mts", "cts"]) {
        const file = path.join(dir, name + "." + ext);
        fs.copyFileSync(path.join(input, "types.ts"), file);
        files.push(file);
      }
    }
    const base = {
      target: "ES2022",
      strict: true,
      skipLibCheck: false,
      noEmit: true,
      lib: ["ES2022"],
      types: [],
    };
    clean(
      compile({
        files,
        compilerOptions: {
          ...base,
          module: "NodeNext",
          moduleResolution: "NodeNext",
        },
      }),
    );
    clean(
      compile({
        files: files.filter((f) => f.endsWith(".mts")),
        compilerOptions: {
          ...base,
          module: "ESNext",
          moduleResolution: "Bundler",
        },
      }),
    );
    if (subjects.includes("auth")) {
      console.log(
        manager,
        run(dir, "node", [path.join(__dirname, "auth-chrome.cjs")], {
          VAUTH_BROWSER: path.join(folder("auth"), "index.mjs"),
          VAUTH_CALLBACK: path.join(folder("auth"), "callback.cjs"),
        }).trim(),
      );
    }
    const entries = Object.fromEntries(
      ["logger", ...subjects.filter((name) => name !== "auth")].map((name) => [
        name,
        path.join(folder(name), "index.mjs"),
      ]),
    );
    console.log(
      manager,
      run(dir, "node", [
        path.join(__dirname, "browser.cjs"),
        JSON.stringify(entries),
      ]).trim(),
    );
  }
  console.log(
    "Client archives passed fresh and frozen installs, runtime comparisons, shared exports and strict TypeScript",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
