"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { load, candidate } = require("./callers.cjs");
const { lib, fixture, confirmations } = require("./inquirer.cjs");
const id = "yoctocolors-cjs",
  ref = fixture.resolve(id);
const file = process.env.VPM_LEAF_INSTALL
  ? candidate.resolve("vyoctocolors-cjs")
  : require.resolve("../../packages/vyoctocolors-cjs");
const helpers = {
  "@inquirer/ansi": candidate("vinquirer-ansi"),
  "@inquirer/figures": candidate("vinquirer-figures"),
  "cli-width": candidate("vcli-width"),
  "mute-stream": candidate("vmute-stream"),
};
const profiles = [
  {},
  { TERM: "dumb" },
  { TERM: "xterm-256color" },
  { NO_COLOR: "1", TERM: "xterm-256color" },
  { CI: "true" },
  { COLORTERM: "truecolor" },
  { NODE_DISABLE_COLORS: "1" },
  { FORCE_COLOR: "0" },
  { FORCE_COLOR: "1" },
  { FORCE_COLOR: "" },
  { FORCE_COLOR: "false" },
  { FORCE_COLOR: "1", NO_COLOR: "1" },
];
function detect() {
  const sample =
    'const [a,b]=process.argv.slice(1).map(file=>require(file));require("node:assert/strict").equal(a.green("ok"),b.green("ok"))';
  for (const env of profiles)
    execFileSync(process.execPath, ["-e", sample, file, ref], {
      env: { PATH: process.env.PATH, ...env },
      stdio: "pipe",
    });
}
async function main() {
  detect();
  let comparisons = 0,
    prompts = 0;
  for (const enabled of [false, true]) {
    const terminal = {
      "node:tty": { WriteStream: { prototype: { hasColors: () => enabled } } },
    };
    const original = load(ref, terminal),
      colors = load(file, terminal);
    assert.deepEqual(Object.keys(colors).sort(), Object.keys(original).sort());
    for (const style of Object.keys(original)) {
      for (const sample of [
        "",
        "?",
        "✔ Yes",
        "a\r\nb",
        "$& $1",
        "노트 👋",
        "\x1b[0m",
        "\x1b[22m\x1b[22m",
        "\x1b[39mX\x1b[39m",
        "\x1b[49m",
      ]) {
        assert.equal(colors[style](sample), original[style](sample), style);
        comparisons++;
      }
      for (const inner of Object.keys(original)) {
        const text = original[inner]("Y") + "/" + original[inner]("n");
        assert.equal(
          colors[style](text),
          original[style](text),
          style + " around " + inner,
        );
        comparisons++;
      }
    }
    function snapshot(palette) {
      const overrides = { [id]: palette };
      const { defaultTheme: t } = load(lib("theme"), overrides);
      const { Separator } = load(lib("Separator"), overrides);
      return [
        t.prefix,
        t.spinner,
        new Separator().separator,
        ...Object.values(t.style).map((fn) => fn("OK")),
      ];
    }
    assert.deepEqual(snapshot(colors), snapshot(original));
    for (const other of [{}, helpers]) {
      let styled = 0;
      prompts += await confirmations(
        { [id]: colors, ...other },
        {
          baseline: { [id]: original },
          observe({ text }) {
            // The prompt's question mark may be supplied by picocolors even in plain mode.
            if (text.includes("\x1b[1m")) styled++;
          },
        },
      );
      assert.equal(styled, enabled ? 80 : 0);
    }
  }
  console.log({ profiles: profiles.length, comparisons, prompts });
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
