"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/terminal-layout-conformance/";
const create = require(path.resolve(root, dir, "msw-cli.cjs"));
const upstream = "yargs",
  vpm = "vyargs";
function invocation(name, args, validate) {
  return {
    name,
    make(line) {
      const run = create(line === upstream);
      return () => run(args);
    },
    validate,
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      invocation("Register and dispatch msw init", ["init", "public"], (v) =>
        assert.deepEqual(v.init._, ["init", "public"]),
      ),
      invocation(
        "Worker directory and save flag",
        ["init", "./static", "--save", "--cwd", "site/../app"],
        (v) => {
          assert.equal(v.init.cwd, "app");
          assert.equal(v.init.save, true);
        },
      ),
      invocation("Worker help at 80 columns", ["init", "--help"], (v) => {
        assert.match(v.output, /msw init \.\/static --save/);
        assert.equal(v.init, undefined);
      }),
    ],
    files: [
      "index.cjs",
      "yargs.cjs",
      "messages.json",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "command.cjs",
      dir + "msw-cli.cjs",
      dir + "callers.cjs",
      dir + "prepare-command.cjs",
      dir + "args/package-lock.json",
      "../vyargs-parser/index.cjs",
      "../vcliui/index.cjs",
      "../vy18n/index.cjs",
      "../vescalade/sync.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
