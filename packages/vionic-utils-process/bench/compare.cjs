"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const {
  rebind,
} = require("../../../scripts/native-run-conformance/fixture.cjs");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const upstream = "@ionic/utils-process",
  vpm = "vionic-utils-process";
const installed = path.resolve(
  root,
  fixture,
  "node_modules",
  upstream,
  "dist/index.js",
);
const dirs = Array.from({ length: 24 }, (_, i) =>
  i === 3 ? "" : "/mobile tools/" + i,
);
const joined = dirs.join(path.delimiter);
const vars = Object.fromEntries(
  Array.from({ length: 48 }, (_, i) => ["VAR_" + i, "v" + i]),
);
const posix = { ...vars, PATH: "/sdk" },
  windows = { ...vars, Path: "C:/sdk" };
const dictionary = Object.assign(Object.create(null), posix);
const patch = { PATH: "/local" + path.delimiter + joined };
const winPatch = { PATH: "C:/tools;C:/sdk" };
function measure(name, work, expected, win = false) {
  return {
    name,
    make(side) {
      const api = win
        ? side === upstream
          ? rebind(installed, {
              "@ionic/utils-terminal": { TERMINAL_INFO: { windows: true } },
              path: path.win32,
            })
          : rebind(path.join(root, "index.cjs"), {
              "node:process": { platform: "win32" },
              "node:path": path.win32,
            })
        : side === upstream
          ? require(installed)
          : require(root);
      return () => work(api);
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure(
        "Host environment with PATH override",
        (api) => api.createProcessEnv(posix, patch).PATH,
        patch.PATH,
      ),
      measure(
        "Dictionary source with PATH override",
        (api) => api.createProcessEnv(dictionary, patch).PATH,
        patch.PATH,
      ),
      measure(
        "Windows Path override (simulated)",
        (api) => api.createProcessEnv(windows, winPatch).Path,
        winPatch.PATH,
        true,
      ),
      measure("24 PATH entries", (api) => api.getPathParts(joined), dirs),
      measure(
        "Windows PATHEXT (simulated)",
        (api) => api.getPathParts(".COM;.EXE;.BAT;.CMD"),
        [".COM", ".EXE", ".BAT", ".CMD"],
        true,
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vionic-utils-object/index.cjs",
      "../../scripts/native-run-conformance/fixture.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
