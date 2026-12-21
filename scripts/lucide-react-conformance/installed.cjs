"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { compile, clean } = require("../platform-types.cjs");

module.exports = function verify(
  dir,
  manager,
  run,
  family,
  installOnly = true,
) {
  for (const file of ["archive-check.mjs", "names.cjs"])
    fs.copyFileSync(path.join(__dirname, file), dir + "/" + file);
  for (const runtime of ["node", "bun"])
    process.stdout.write(run(runtime, ["archive-check.mjs"], dir));
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(__dirname + "/consumer.ts", dir + "/consumer." + ext);
  for (const bundler of [false, true])
    clean(
      compile({
        compilerOptions: {
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          types: [],
          target: "ES2022",
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          module: bundler ? "ESNext" : "NodeNext",
          moduleResolution: bundler ? "Bundler" : "NodeNext",
        },
        files: bundler
          ? [dir + "/consumer.mts"]
          : [dir + "/consumer.mts", dir + "/consumer.cts"],
      }),
    );

  const env = { VPM_LUCIDE_INSTALL: dir };
  for (const runtime of ["node", "bun"])
    for (const mode of ["production", "development"])
      process.stdout.write(
        run(runtime, [path.join(__dirname, "contract.cjs")], dir, {
          ...env,
          NODE_ENV: mode,
        }),
      );
  if (manager === "npm" && !installOnly)
    process.stdout.write(
      run("node", [path.join(__dirname, "browser.cjs")], dir, env),
    );
};
