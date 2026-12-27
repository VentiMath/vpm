"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("./callers.cjs");
const runner = require("./msw-cli.cjs");
const control = runner(true),
  run = runner(false);
let count = 0;
function same(args, width = 80, locale) {
  const a = locale ? runner(true, locale) : control;
  const b = locale ? runner(false, locale) : run;
  const expected = a(args, width),
    actual = b(args, width);
  try {
    assert.deepEqual(actual, expected);
  } catch (error) {
    console.error({ args, width, locale });
    throw error;
  }
  count++;
}
for (const prefix of [
  [],
  ["init"],
  ["--help", "init"],
  ["init", "--save"],
  ["--cwd", "other", "init"],
  ["other"],
]) {
  for (const directory of [
    [],
    ["public"],
    ["./dir with spaces"],
    ["1", "-2", "3.5", "8e20"],
    ["一"],
    ["help"],
  ]) {
    for (const flags of [
      [],
      ["--save"],
      ["--no-save"],
      ["--save=false"],
      ["--save", "false"],
      ["--help"],
      ["--version"],
      ["--", "12", "--save"],
      ["--public-dir", "dir/../static"],
      ["--other", "arg"],
    ]) {
      same([...prefix, ...directory, ...flags]);
    }
  }
}
for (const flags of [
  ["--cwd", "a/../test"],
  ["--cwd=./foo/../public"],
  ["--cwd"],
  ["--cwd", "--save"],
  ["--cwd", "../My Project", "--save"],
  ["--save", "--cwd", "./test"],
  ["--cwd", "./test", "--no-save"],
]) {
  same(["init", "public", ...flags]);
}
for (let width = 8; width <= 150; width++) {
  same(["--help"], width);
  same(["init", "--help"], width);
}
for (const locale of ["fr", "es", "de", "pt_BR", "ja", "zh_CN"]) {
  same([], 80, locale);
  same(["init", "--help"], 80, locale);
}
const repeated = ["init", "public", "--cwd", "a", "--cwd", "./a/../b"];
assert.throws(() => control(repeated), TypeError);
assert.equal(run(repeated).init.cwd, "b");
assert.equal(typeof candidate("vyargs").command, "function");
console.log(
  count,
  "MSW command comparisons plus repeated directory regression passed",
);
