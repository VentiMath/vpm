"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/sass-helpers-conformance/";
const upstream = "supports-color",
  vpm = "vsupports-color";
for (const name of [
  "FORCE_COLOR",
  "NO_COLOR",
  "TERM_PROGRAM",
  "COLORTERM",
  "CI",
  "TEAMCITY_VERSION",
  "TF_BUILD",
  "AGENT_NAME",
])
  delete process.env[name];
process.argv = process.argv.slice(0, 2);
process.env.TERM = "xterm-256color";
const control = require(
    path.join(root, fixture, "node_modules/supports-color"),
  ),
  candidate = require("../index.cjs");
const cases = [
  ["Terminal detection", true, undefined, 2],
  ["Terminal without CLI flags", true, { sniffFlags: false }, 2],
].map(([name, isTTY, options, level]) => ({
  name,
  make(line) {
    const api = line === upstream ? control : candidate,
      stream = { isTTY };
    return () => api.supportsColor(stream, options);
  },
  validate(value) {
    a.equal(value?.level || 0, level);
  },
}));
// A constant redirected stream can be folded into a literal false by the JIT.
// Give both workers the same changing mix of terminals and pipes.
cases.unshift({
  name: "Eight mixed streams",
  make(line) {
    const api = line === upstream ? control : candidate;
    const streams = [false, true, false, false, true, false, true, false].map(
      (isTTY) => ({ isTTY }),
    );
    let first = 0;
    return () => {
      let total = 0;
      for (let i = 0; i < streams.length; i++) {
        const result = api.supportsColor(streams[(i + first) & 7]);
        if (result) total += result.level;
      }
      first = (first + 1) & 7;
      return total;
    };
  },
  validate(n) {
    a.equal(n, 6);
  },
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "detect.cjs",
      "package.json",
      "PROVENANCE.json",
      "../vhas-flag/index.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
