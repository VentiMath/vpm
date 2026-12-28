"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  control = "../../scripts/babel-modules-conformance/";
const upstream = "@babel/helper-module-imports",
  vpm = "vbabel-helper-module-imports";
function measure(name, body, method, match) {
  return {
    name,
    make(side) {
      const api = require(
        side === vpm
          ? root
          : path.resolve(root, control, "node_modules", upstream),
      );
      const { inject } = require(path.resolve(root, control, "host.cjs"));
      return () => inject(api, "module", body, method);
    },
    validate(code) {
      assert.match(code, match);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      measure(
        "Merge named import",
        'import { a } from "pkg"; use(a)',
        (m, p) => m.addNamed(p, "b", "pkg"),
        /a, b as _b/,
      ),
      measure(
        "Default with collision",
        "const _view = 0;",
        (m, p) => m.addDefault(p, "pkg", { nameHint: "view" }),
        /import _view2/,
      ),
      measure(
        "Namespace and side effect",
        "run()",
        (m, p) => {
          m.addSideEffect(p, "startup");
          return m.addNamespace(p, "lib");
        },
        /import \* as _lib/,
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vbabel-helper-validator-identifier/index.cjs",
      control + "host.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
