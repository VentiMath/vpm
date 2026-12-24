"use strict";
const a = require("node:assert/strict"),
  test = require("node:test"),
  color = require("vsupports-color");
const path = require("node:path");
const { flags, depth } = require(
  path.join(path.dirname(require.resolve("vsupports-color")), "detect.cjs"),
);
test("commonjs and module expose the same snapshots", async () => {
  const mod = await import("vsupports-color");
  a.equal(mod.default, color);
  a.equal(mod.stdout, color.stdout);
  a.equal(mod.stderr, color.stderr);
  a.equal(mod.supportsColor, color.supportsColor);
});
test("plain and redirected outputs differ even on a color terminal", () => {
  for (const [term, level] of [
    ["dumb", 0],
    ["linux", 1],
    ["xterm-256color", 2],
    ["screen", 1],
  ]) {
    a.equal(depth(true, { TERM: term }), level);
    a.equal(depth(false, { TERM: term }), 0);
  }
});
test("CLI choices obey the option terminator and the environment", () => {
  const cli = flags(["--color=16m", "--", "--no-color"]);
  a.equal(depth(false, {}, cli), 3);
  a.equal(depth(false, { FORCE_COLOR: "0" }, cli), 0);
  a.equal(depth(false, { FORCE_COLOR: "2" }, flags(["--no-color"])), 2);
  a.equal(depth(true, { TERM: "screen" }, flags(["--no-color", "--color"])), 0);
  a.equal(depth(false, {}, flags(["--", "--color"])), 0);
  a.equal(depth(false, { FORCE_COLOR: "-1" }), 0);
  a.equal(depth(true, { FORCE_COLOR: "invalid", TERM: "xterm" }), 1);
});
test("isolates each probe and skips CLI flags on request", () => {
  const prior = process.env.FORCE_COLOR,
    term = process.env.TERM;
  try {
    process.env.FORCE_COLOR = "3";
    process.env.TERM = "dumb";
    const probe = () =>
      color.supportsColor({ isTTY: false }, { sniffFlags: false });
    const first = probe();
    a.equal(first.level, 3);
    first.has256 = false;
    a.equal(probe().has256, true);
    process.env.FORCE_COLOR = "false";
    a.equal(probe(), false);
  } finally {
    if (prior === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = prior;
    if (term === undefined) delete process.env.TERM;
    else process.env.TERM = term;
  }
});
test("CI and terminal programs use color when the output supports it", () => {
  a.equal(depth(true, { CI: "1", GITHUB_ACTIONS: "true" }), 1);
  a.equal(depth(false, { CI: "1", GITHUB_ACTIONS: "true" }), 0);
  a.equal(depth(true, { CI: "true", TERM: "xterm" }), 0);
  a.equal(
    depth(true, { TERM_PROGRAM: "iTerm.app", TERM_PROGRAM_VERSION: "3.3" }),
    3,
  );
  a.equal(depth(true, { TERM_PROGRAM: "Apple_Terminal" }), 2);
  a.equal(depth(true, { COLORTERM: "truecolor" }), 3);
  a.equal(depth(true, { TERM: "dumb", COLORTERM: "truecolor" }), 0);
});
