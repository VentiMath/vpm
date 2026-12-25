"use strict";
const assert = require("node:assert/strict");
const { fixture, lib, confirmations } = require("./inquirer.cjs");
const { candidate, load } = require("./callers.cjs");
const ref = "@inquirer/figures";
const local = candidate("vinquirer-figures");
const name = process.env.VPM_LEAF_INSTALL
  ? candidate.resolve("vinquirer-figures")
  : require.resolve("../../packages/vinquirer-figures");
const hosts = [
  {},
  { TERM: "linux" },
  { TERM: "dumb" },
  { TERM: "xterm" },
  { TERM: "xterm-256color" },
  { TERM: "alacritty" },
  { WT_SESSION: "session" },
  { WT_SESSION: "" },
  { TERMINUS_SUBLIME: "1" },
  { TERM_PROGRAM: "vscode" },
  { TERM_PROGRAM: "Terminus-Sublime" },
  { TERM_PROGRAM: "other" },
  { ConEmuTask: "{cmd::Cmder}" },
  { ConEmuTask: "{cmd::cmd}" },
  { TERMINAL_EMULATOR: "JetBrains-JediTerm" },
  { TERM: "linux", WT_SESSION: "session" },
];
function forHost(filename, platform, env) {
  return load(filename, { "node:process": { platform, env } });
}
function line(api) {
  const { Separator } = load(lib("Separator"), { [ref]: api });
  return new Separator().separator;
}
function compare(api, control) {
  assert.equal(line(api), line(control));
  assert.ok(line(api).includes("─".repeat(14)));
  for (const group of ["mainSymbols", "fallbackSymbols", "default"]) {
    for (const [key, glyph] of Object.entries(api[group])) {
      assert.equal(glyph, control[group][key], key);
    }
  }
  const text =
    "\x1b[92m" + Object.values(api.mainSymbols).join(" / ") + "✔✔\x1b[0m";
  for (const useFallback of [undefined, false, true]) {
    assert.equal(
      api.replaceSymbols(text, { useFallback }),
      control.replaceSymbols(text, { useFallback }),
    );
  }
}
async function run(api, reference, others = {}) {
  let completed = 0;
  const cases = await confirmations(
    { [ref]: api, ...others },
    {
      baseline: reference ? { [ref]: reference } : undefined,
      observe({ answer, text }, config) {
        if (config.theme) {
          assert.ok(text.includes(config.theme.prefix));
          assert.ok(!text.includes(api.default.tick));
        } else if (answer !== "aborted") {
          assert.ok(
            text.includes(api.default.tick),
            "completion glyph missing",
          );
          completed++;
        }
      },
    },
  );
  assert.equal(completed, 30);
  return cases;
}
async function main() {
  compare(local, fixture(ref));
  let profiles = 0;
  for (const platform of ["win32", "linux", "darwin"]) {
    for (const env of hosts) {
      compare(
        forHost(name, platform, env),
        forHost(fixture.resolve(ref), platform, env),
      );
      profiles++;
    }
  }
  const prompts = await run(local);
  const helpers = {
    "@inquirer/ansi": candidate("vinquirer-ansi"),
    "cli-width": candidate("vcli-width"),
    "mute-stream": candidate("vmute-stream"),
  };
  const combined = await run(local, undefined, helpers);
  const fallback = await run(
    forHost(name, "win32", {}),
    forHost(fixture.resolve(ref), "win32", {}),
    helpers,
  );
  console.log({ profiles, prompts, combined, fallback });
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
