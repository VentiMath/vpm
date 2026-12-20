"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { compile, clean, root } = require("../platform-types.cjs");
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
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true, force: true });
    run(dir, tool, [
      ...(tool === "bun" ? ["install", "--frozen-lockfile"] : ["ci"]),
      ...flags,
    ]);
    const pkg = path.join(dir, "node_modules/vcapacitor-core");
    assert.equal(
      require(path.join(pkg, "package.json")).dependencies,
      undefined,
    );
    const app = path.join(dir, "node_modules/vcapacitor-app");
    assert.equal(
      require(path.join(app, "package.json")).dependencies["vcapacitor-core"],
      require(path.join(pkg, "package.json")).version,
    );

    const smoke = path.join(dir, "smoke.mjs");
    fs.writeFileSync(
      smoke,
      `import {createRequire} from "node:module";
     import {Capacitor,registerPlugin} from "vcapacitor-core";
     import {App} from "vcapacitor-app";
     const require=createRequire(import.meta.url);
     const cjs=require("vcapacitor-core");
     if (App!==require("vcapacitor-app").App || App!==Capacitor.Plugins.App) throw Error("split App plugin");
     if (Capacitor!==cjs.Capacitor || registerPlugin("Push")!==cjs.registerPlugin("Push")) throw Error("split plugin registry");`,
    );
    for (const runtime of ["node", "bun"]) {
      run(dir, runtime, [smoke]);
    }
    for (const name of packages) {
      const isApp = name === "vcapacitor-app";
      const source = path.join(root, "packages", name);
      const checks = path.join(__dirname, "..", name.slice(1) + "-conformance");
      const installed = path.join(dir, "node_modules", name);
      const env = {
        [isApp ? "VCAP_APP_ENTRY" : "VCAP_ENTRY"]: path.join(
          installed,
          "index.cjs",
        ),
      };
      for (const runtime of ["node", "bun"]) {
        run(dir, runtime, [path.join(checks, "check.cjs")], env);
        run(
          dir,
          runtime,
          [
            runtime === "bun" ? "test" : "--test",
            path.join(
              source,
              "test",
              isApp ? "app.test.cjs" : "bridge.test.cjs",
            ),
          ],
          env,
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
            path.join(checks, "browser.cjs"),
            path.join(installed, "index.mjs"),
          ]).trim(),
        );
    }
  }
  console.log(
    "Packed vcapacitor-core and vcapacitor-app passed fresh and frozen installs, shared CJS/ESM state, runtime comparisons and strict TypeScript consumers.",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
