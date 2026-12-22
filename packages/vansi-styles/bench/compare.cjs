"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "ansi-styles",
  vpm = "vansi-styles";
const { createRequire } = require("node:module");
const control = createRequire(root + "/" + fixture + "package.json");
const names = ["cyan", "yellow", "green", "magenta", "gray", "white"];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      {
        name: "Six diagnostic theme entries",
        make(line) {
          const styles =
            line === upstream ? control(upstream) : require("../index.cjs");
          return () => {
            let count = 0;
            for (let i = 0; i < names.length; i++) {
              const pair = styles[names[i]];
              count += pair.open.length + pair.close.length;
            }
            return count;
          };
        },
        validate(value) {
          assert.equal(value, 60);
        },
      },
      {
        name: "Highlighted registration form",
        make(line) {
          const { print } = control("./ansi.cjs")(line === vpm);
          return () => print();
        },
        validate(value) {
          assert.match(value, /Learners/);
          assert.match(value, /\x1b\[/);
        },
      },
    ],
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      ...["caller.cjs", "ansi.cjs", "package-lock.json"].map(
        (file) => fixture + file,
      ),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
