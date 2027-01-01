"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const a = require("node:assert/strict");
const { compile, clean } = require("../platform-types.cjs");

// Shared by the package archive suite and the immutable release checker.
module.exports = function installed(dir, manager, run, installOnly = false) {
  const app = dir,
    packages = path.resolve(__dirname, "../../packages");
  const current =
    require(app + "/node_modules/apexcharts/package.json").version !== "4.5.0";
  const command = run;
  run = (runtime, args, cwd, env) =>
    command(runtime, args, cwd, { ...env, VPM_CHART_INSTALL: app });
  // Exercise the application peer on the frozen install. No workspace aliases.
  if (manager === "bun" && !installOnly) {
    process.stdout.write(
      run("node", [path.resolve(__dirname, "vite.cjs")], app),
    );
  }
  for (const runtime of ["node", "bun"]) {
    run(runtime, [path.resolve(__dirname, "contract.cjs")], app);
    for (const mode of ["development", "production"])
      run(
        runtime,
        [path.resolve(__dirname, "../prop-types-conformance/chart.cjs")],
        app,
        { NODE_ENV: mode },
      );
  }
  fs.copyFileSync(
    packages + "/vreact-apexcharts/test/dom.ts",
    app + "/consumer.cts",
  );
  fs.copyFileSync(
    packages + "/vreact-apexcharts/test/import.mts",
    app + "/consumer.mts",
  );
  for (const mode of ["NodeNext", "Bundler"]) {
    const config = {
      compilerOptions: {
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        types: [],
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: mode === "Bundler" ? "ESNext" : mode,
        moduleResolution: mode,
      },
      files:
        mode === "Bundler"
          ? [app + "/consumer.mts"]
          : [app + "/consumer.cts", app + "/consumer.mts"],
    };
    const checked = compile(config);
    if (current || !checked.diagnostics.length) clean(checked);
    else {
      // ApexCharts 4.5 uses "declare module ApexCharts", which TypeScript 7
      // diagnoses in the peer alone. Match that exact baseline, then run with
      // the application's library-check setting as well.
      const peer = app + "/node_modules/apexcharts/types/apexcharts.d.ts";
      const base = compile({ ...config, files: [peer] });
      a.deepEqual(base.diagnostics, [1540]);
      const lines = (r) =>
        r.output.split("\n").filter((l) => l.includes("error TS"));
      a.match(lines(base)[0], /apexcharts\.d\.ts\(60,16\): error TS1540/);
      a.deepEqual(lines(checked), lines(base));
      clean(
        compile({
          ...config,
          compilerOptions: {
            ...config.compilerOptions,
            skipLibCheck: true,
          },
        }),
      );
    }
  }
  console.log(
    manager,
    require(app + "/node_modules/apexcharts/package.json").version,
    "clean and frozen installs, server renders, no new NodeNext or bundler diagnostics",
  );
};
