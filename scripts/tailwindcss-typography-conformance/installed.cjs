"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { compile, clean } = require("../platform-types.cjs");

const root = path.resolve(__dirname, "../../packages/vtailwindcss-typography");

module.exports = async function installed(dir, manager, run, installOnly = false) {
  const modules = path.join(dir, "node_modules");
  const meta = JSON.parse(
    fs.readFileSync(path.join(modules, "vtailwindcss-typography", "package.json")),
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
    "installed typography passed both runtimes and strict types",
  );
  if (manager === "npm" && !installOnly) {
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
};
