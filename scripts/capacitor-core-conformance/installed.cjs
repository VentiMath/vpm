"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { compile, clean, root } = require("../platform-types.cjs");

function checkPackage(name, dir, run, installOnly) {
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
    run(runtime, [path.join(checks, "check.cjs")], dir, env);
    run(
      runtime,
      [
        runtime === "bun" ? "test" : "--test",
        path.join(
          source,
          "test",
          isApp ? "app.test.cjs" : "bridge.test.cjs",
        ),
      ],
      dir,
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
  if (!installOnly) {
    const script = path.join(checks, "browser.cjs");
    const entry = path.join(installed, "index.mjs");
    console.log(run("node", [script, entry], dir).trim());
  }
}

module.exports = function installed(dir, tool, run, installOnly = false) {
  const pkg = path.join(dir, "node_modules/vcapacitor-core");
  assert.equal(require(path.join(pkg, "package.json")).dependencies, undefined);
  const smoke = path.join(dir, "smoke.mjs");
  fs.copyFileSync(path.join(__dirname, "consumer.mjs"), smoke);
  for (const runtime of ["node", "bun"]) run(runtime, [smoke], dir);
  for (const name of ["vcapacitor-core", "vcapacitor-app"])
    checkPackage(name, dir, run, installOnly);
  console.log(tool + " verified one shared Core for the App plugin and the host");
};
