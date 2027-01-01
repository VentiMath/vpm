"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { compile, clean } = require("../platform-types.cjs");

// Shared by the package archive suite and the immutable release checker.
module.exports = function installed(dir, manager, run, installOnly = false) {
  fs.writeFileSync(
    path.join(dir, "check.mjs"),
    `
       import assert from "node:assert/strict";
       import {createRequire} from "node:module";
       import {v4} from "vuuid/v4";
       import * as uuid from "vuuid";
       const require=createRequire(import.meta.url);
       assert.equal(v4,require("vuuid/v4").v4);
       assert.equal(v4,uuid.v4);
       assert.equal(uuid.version(v4()),4);
       assert.equal(uuid.version(uuid.v1()),1);
       assert.equal(uuid.v5("python.org",uuid.v5.DNS),"886313e1-3b8a-5372-9b90-0c9aee199e5d");
     `,
  );
  for (const runtime of ["node", "bun"]) run(runtime, ["check.mjs"], dir);
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(
      path.join(__dirname, "consumer.ts"),
      path.join(dir, "consumer." + ext),
    );
  for (const bundler of [false, true])
    clean(
      compile({
        compilerOptions: {
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          target: "ES2022",
          lib: ["ES2022"],
          types: [],
          module: bundler ? "ESNext" : "NodeNext",
          moduleResolution: bundler ? "Bundler" : "NodeNext",
        },
        files: (bundler ? ["mts"] : ["mts", "cts"]).map((ext) =>
          path.join(dir, "consumer." + ext),
        ),
      }),
    );
  if (!installOnly) return require("./browser.cjs")([dir]);
};
