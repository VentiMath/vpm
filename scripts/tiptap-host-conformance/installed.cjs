"use strict";
const fs = require("node:fs");
const root = require("node:path").resolve(__dirname, "../..");

function setup(dir) {
  for (const file of ["consumer.mts", "probe.cjs"])
    fs.copyFileSync(
      root + "/packages/vtiptap-pm/test/" + file,
      dir + "/" + file,
    );
  fs.copyFileSync(dir + "/consumer.mts", dir + "/consumer.cts");
  fs.copyFileSync(
    root + "/packages/vtiptap-react/test/adapter.test.cjs",
    dir + "/adapter.test.cjs",
  );
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(
      root + "/packages/vtiptap-react/test/consumer.mts",
      dir + "/react." + ext,
    );
}

function check(dir, run) {
  for (const runtime of ["node", "bun"])
    for (const mode of ["esm", "cjs"]) run(runtime, ["probe.cjs", mode], dir);
  for (const runtime of ["node", "bun"])
    run(
      runtime,
      [runtime === "bun" ? "test" : "--test", "./adapter.test.cjs"],
      dir,
    );
  for (const mode of ["NodeNext", "Bundler"]) {
    fs.writeFileSync(
      dir + "/tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          module: mode === "NodeNext" ? mode : "ESNext",
          moduleResolution: mode,
          noEmit: true,
          strict: true,
          target: "ES2022",
          types: [],
        },
      }),
    );
    run(root + "/node_modules/.bin/tsc", ["-p", "."], dir);
  }
}
module.exports = { setup, check };
