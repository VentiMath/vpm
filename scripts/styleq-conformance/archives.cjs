"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { root, compile, clean } = require("../platform-types.cjs");

function verify(packages, consumerCheck) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-style-consumer-"));
  function run(cwd, exe, args, env = {}) {
    return execFileSync(exe, args, {
      cwd,
      encoding: "utf8",
      timeout: 120000,
      env: {
        ...process.env,
        npm_config_cache: path.join(tmp, "npm-cache"),
        BUN_INSTALL_CACHE_DIR: path.join(tmp, "bun-cache"),
        ...env,
      },
    });
  }
  try {
    const dependencies = {};
    for (const name of packages) {
      const [pack] = JSON.parse(
        run(tmp, "npm", [
          "pack",
          "--ignore-scripts",
          "--offline",
          "--json",
          path.join(root, "packages", name),
        ]),
      );
      assert.deepEqual(pack.files.map((item) => item.path).sort(), [
        "LICENSE",
        "PROVENANCE.json",
        "README.md",
        "index.cjs",
        "index.d.cts",
        "index.d.mts",
        "index.mjs",
        "package.json",
      ]);
      dependencies[name] = "file:../" + pack.filename;
    }
    for (const manager of ["npm", "bun"]) {
      const dir = path.join(tmp, manager);
      fs.mkdirSync(dir);
      fs.writeFileSync(
        path.join(dir, "package.json"),
        JSON.stringify({
          name: "style-consumer",
          private: true,
          dependencies,
          ...(manager === "bun" ? { overrides: dependencies } : {}),
        }),
      );
      const flags = ["--offline", "--ignore-scripts", "--no-audit"];
      run(dir, manager, ["install", ...flags]);
      fs.rmSync(path.join(dir, "node_modules"), { recursive: true });
      run(dir, manager, [
        ...(manager === "npm" ? ["ci"] : ["install", "--frozen-lockfile"]),
        ...flags,
      ]);
      const files = [];
      for (const name of packages) {
        const entry = path.join(dir, "node_modules", name, "index.cjs");
        const exported = name === "vstyleq" ? "styleq" : "props";
        const test = path.join(dir, name + ".mjs");
        fs.writeFileSync(
          test,
          `import {createRequire} from "node:module";
      import {${exported}} from "${name}";
      if (${exported}!==createRequire(import.meta.url)("${name}").${exported}) throw Error("split exports");`,
        );
        for (const runtime of ["node", "bun"]) {
          run(dir, runtime, [test]);
          run(
            dir,
            runtime,
            [
              path.join(
                root,
                "scripts",
                name.slice(1) + "-conformance",
                "check.cjs",
              ),
            ],
            { [name.slice(1).toUpperCase() + "_ENTRY"]: entry },
          );
        }
        for (const ext of ["mts", "cts"]) {
          const file = path.join(dir, name + "-consumer." + ext);
          fs.copyFileSync(
            path.join(root, "packages", name, "test/types.ts"),
            file,
          );
          files.push(file);
        }
      }
      const options = {
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        types: [],
        lib: ["ES2022"],
        target: "ES2022",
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
          files: files.filter((f) => f.endsWith("mts")),
          compilerOptions: {
            ...options,
            module: "ESNext",
            moduleResolution: "Bundler",
          },
        }),
      );
    }
    consumerCheck?.({ tmp, dependencies, run });
    console.log(
      packages.join(" + "),
      "passed clean and frozen installs, both module formats, comparisons and strict declarations.",
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
}
module.exports = verify;
if (require.main === module) verify(["vstyleq"]);
