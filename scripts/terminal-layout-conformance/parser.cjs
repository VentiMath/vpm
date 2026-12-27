"use strict";
const assert = require("node:assert/strict");
const { command, fixture } = require("./command.cjs");
const { candidate } = require("./callers.cjs");
const reference = fixture("yargs-parser"),
  parser = candidate("vyargs-parser");
const baseline = command({});
let passes = 0;
const run = command({
  "yargs-parser": Object.assign((...args) => parser(...args), parser, {
    detailed(tokens, options) {
      const expected = reference.detailed(tokens, options);
      const actual = parser.detailed(tokens, options);
      assert.deepEqual(actual, expected, JSON.stringify(tokens));
      passes++;
      return actual;
    },
  }),
});
let commands = 0;
function verify(args) {
  const expected = baseline(args);
  const count = passes;
  assert.deepEqual(run(args), expected, JSON.stringify(args));
  assert.ok(passes > count);
  commands++;
}
for (const dir of [
  [],
  ["public"],
  ["./site/public"],
  ["./with space"],
  ["./外部"],
  ["123"],
])
  for (const flag of [
    [],
    ["--save"],
    ["--no-save"],
    ["--save=false"],
    ["--save", "true"],
    ["--save", "false"],
    ["--save=true"],
    ["--save", "--no-save"],
  ])
    for (const cwd of [
      [],
      ["--cwd", "."],
      ["--cwd=app/../site"],
      ["--cwd", "../with spaces/"],
      ["--cwd", "12"],
      ["--cwd=-test"],
    ])
      verify(["init", ...dir, ...flag, ...cwd]);
for (const args of [
  [],
  ["init", "--help"],
  ["--help"],
  ["--version"],
  ["init", "--version"],
  ["init", "--public-dir", "./a/b"],
  ["init", "--publicDir=./assets"],
  ["init", "--cwd"],
  ["init", "--cwd", "--save"],
  ["init", "--save", "--", "--example"],
  ["init", "a", "-x"],
  ["init", "public", "--extra-mode=abc"],
])
  verify(args);

// A repeated normalized option used to throw while defining the same property twice.
const repeat = ["init", "public", "--cwd", "old", "--cwd", "a/../new"];
assert.throws(
  () => baseline(repeat),
  /redefine property: cwd|setter of an unconfigurable property/,
);
assert.equal(command({ "yargs-parser": parser })(repeat).init.cwd, "new");
console.log({ commands, passes, repeatedDirectory: "new" });
