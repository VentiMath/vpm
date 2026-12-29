"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs");
const { resolve, dirname } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vtmp",
  upstream = "tmp",
  fixture = "../../scripts/pirates-conformance/worker-control";
const code = "module.exports = file => file.source.toUpperCase();\n";
const caller = Buffer.from(code);
function measure(name, kind) {
  return {
    name,
    async: kind !== "sync",
    make(side) {
      const tmp = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      const options = {
        prefix: "jscodeshift",
        postfix: ".cjs",
        tmpdir: dirname(process.env.VPM_BENCH_WORKER),
      };
      tmp.setGracefulCleanup();
      if (kind === "sync")
        return () => {
          const entry = tmp.fileSync(options);
          entry.removeCallback();
          return entry.name;
        };
      return () =>
        new Promise((yes, no) =>
          tmp.file(options, (e, path, fd, remove) => {
            if (e) return no(e);
            const finish = () => remove((err) => (err ? no(err) : yes(path)));
            if (kind === "async") return finish();
            fs.write(fd, caller, (err, n) => {
              if (err || n !== caller.length)
                return no(err || Error("short write"));
              fs.close(fd, (error) => (error ? no(error) : finish()));
            });
          }),
        );
    },
    validate(name) {
      assert.ok(name.endsWith(".cjs"));
      assert.equal(fs.existsSync(name), false);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      measure("Create and remove", "async"),
      measure("Write transform and close before removal", "runner"),
      measure("Synchronous create and remove", "sync"),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
