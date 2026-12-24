"use strict";
const a = require("node:assert/strict"),
  p = require("node:path"),
  { entry, fixture, controls } = require("./fixture.cjs");
const target = entry("vsupports-color"),
  control = require.resolve("supports-color");
const terms = [
  {},
  ...[
    "xterm",
    "screen",
    "linux",
    "dumb",
    "xterm-256color",
    "vt100",
    "unknown",
  ].map((TERM) => ({ TERM })),
  { TERM_PROGRAM: "Apple_Terminal" },
  { TERM_PROGRAM: "iTerm.app", TERM_PROGRAM_VERSION: "3.2" },
  { COLORTERM: "truecolor" },
  { CI: "true" },
  { CI: "true", GITHUB_ACTIONS: "true" },
  { CI: "1", GITLAB_CI: "1" },
];
const args = [
  [],
  ["--", "--color"],
  ["--no-color", "--color"],
  ...[
    "color",
    "colors",
    "color=true",
    "color=always",
    "color=256",
    "color=full",
    "color=truecolor",
    "color=16m",
    "no-color",
    "no-colors",
    "color=never",
    "color=false",
  ].map((x) => ["--" + x]),
];
const keys = new Set([
  "NO_COLOR",
  "TERM",
  "TERM_PROGRAM",
  "TERM_PROGRAM_VERSION",
  "COLORTERM",
  "CI",
  "CI_NAME",
  "TEAMCITY_VERSION",
  "FORCE_COLOR",
  "TF_BUILD",
  "AGENT_NAME",
  "GITHUB_ACTIONS",
  "GITLAB_CI",
  "TRAVIS",
  "CIRCLECI",
  "APPVEYOR",
  "BUILDKITE",
  "DRONE",
]);
const initial = process.argv,
  prior = Object.fromEntries([...keys].map((k) => [k, process.env[k]]));
function use(data) {
  for (const key of keys)
    if (data[key] === undefined) delete process.env[key];
    else process.env[key] = data[key];
}
function fresh(file) {
  delete require.cache[file];
  return require(file);
}
let count = 0;
try {
  for (const options of args) {
    process.argv = ["node", "sass", ...options];
    for (const FORCE_COLOR of [
      undefined,
      "0",
      "1",
      "2",
      "3",
      "true",
      "false",
      "",
    ]) {
      use({ FORCE_COLOR });
      const old = fresh(control),
        ours = fresh(target);
      a.deepEqual([ours.stdout, ours.stderr], [old.stdout, old.stderr]);
      for (const setting of terms) {
        use({ ...setting, FORCE_COLOR });
        for (const stream of [{ isTTY: true }, { isTTY: false }])
          for (const sniffFlags of [true, false]) {
            const expected = old.supportsColor(stream, { sniffFlags });
            a.deepEqual(
              ours.supportsColor(stream, { sniffFlags }),
              expected,
              JSON.stringify({
                options,
                setting,
                FORCE_COLOR,
                stream,
                sniffFlags,
              }),
            );
            count++;
          }
      }
    }
  }
  process.argv = initial.slice(0, 2);
  use({ TERM: "xterm" });
  // Independent repeated probes must not retain a removed environment override.
  for (const file of [control, target]) {
    const api = fresh(file);
    const level = () => api.supportsColor({ isTTY: false })?.level || 0;
    const before = level();
    process.env.FORCE_COLOR = "1";
    const during = level();
    delete process.env.FORCE_COLOR;
    a.deepEqual([before, during, level()], [0, 1, file === control ? 1 : 0]);
  }
  console.log(count, "stream decisions match supports-color 8.1.1");
  for (const root of controls)
    for (const force of ["0", "1"]) {
      use({ FORCE_COLOR: force });
      process.argv = initial;
      const data = fixture(root, ["supports-color"]);
      try {
        fresh(target);
        const make = data.load(
          p.join(data.modules, "sass-embedded/dist/lib/src/compiler/utils.js"),
        ).newCompileStringRequest;
        for (const opt of [undefined, true, false]) {
          const request = make(
            ".editor {}",
            { importers: [] },
            { alertColor: opt },
          );
          a.equal(request.alertColor, opt ?? force === "1");
        }
        console.log(
          "Sass",
          data.versions["sass-embedded"],
          "diagnostic defaults and explicit overrides passed for FORCE_COLOR=" +
            force,
        );
      } finally {
        data.close();
      }
    }
} finally {
  process.argv = initial;
  use(prior);
}
