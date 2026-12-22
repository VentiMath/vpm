"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/env-paths-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const upstream = "kleur",
  vpm = "vkleur";
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  ["Capacitor asset path", true, (k) => k.bold("build/index.html")],
  ["Plain log output", false, (k) => k.cyan("Sync ios")],
  [
    "Nested warning",
    true,
    (k) => k.yellow("Missing " + k.bold("build/index.html") + " in webDir"),
  ],
  ["Prompt highlight", true, (k) => k.cyan().underline("android")],
].map(([name, enabled, render]) => {
  const k = control(upstream);
  k.enabled = enabled;
  const expected = render(k);
  return {
    name,
    make(line) {
      const colors = load(line);
      colors.enabled = enabled;
      return () => render(colors);
    },
    validate(result) {
      assert.equal(result, expected);
    },
  };
});
// Include an actual mixed-input message as well as the small fixed-cost probes.
const messages = ["build", "../www", "./build/assets", "native/ios/build"];
function missing(colors, path) {
  return (
    "Could not find the web assets directory: " +
    colors.bold(path) +
    ". Please create " +
    colors.bold("index.html") +
    " or set " +
    colors.cyan("webDir") +
    "."
  );
}
const reference = control(upstream);
reference.enabled = true;
const expected = new Set(messages.map((s) => missing(reference, s)));
cases.push({
  name: "Varying missing-build messages",
  make(line) {
    const colors = load(line);
    colors.enabled = true;
    let i = 0;
    return () => missing(colors, messages[i++ & 3]);
  },
  validate(text) {
    assert.ok(expected.has(text));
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
      "package.json",
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      "styles.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
