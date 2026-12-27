"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const parse = require("vyargs-parser");
const options = {
  boolean: ["save", "help"],
  string: ["cwd", "publicDir"],
  normalize: ["cwd", "publicDir"],
  key: { save: true, cwd: true, publicDir: true },
  configuration: { "parse-positional-numbers": false, "populate--": true },
};
test("CJS and ESM share the parser and helpers", async () => {
  assert.equal((await import("vyargs-parser")).default, parse);
  assert.equal(parse.camelCase("--public-dir"), "publicDir");
  assert.equal(parse.decamelize("publicDir"), "public-dir");
  assert.equal(parse.decamelize("savePath", "_"), "save_path");
});
test("discovery and typed passes do not change the argument vector", () => {
  const parts = Object.freeze(["init", "123", "--save", "--cwd=./dir/../app"]);
  assert.deepEqual(parse(parts), {
    _: ["init", 123],
    save: true,
    cwd: "./dir/../app",
  });
  assert.deepEqual(parse(parts, options), {
    _: ["init", "123"],
    save: true,
    cwd: "app",
  });
});
test("the final directory wins, including later assignment", () => {
  const a = parse(
    ["--cwd", "old", "--cwd=a/../site", "--cwd", "./last"],
    options,
  );
  assert.equal(a.cwd, "last");
  a.cwd = "./x/../end";
  assert.equal(a.cwd, "end");
  assert.equal(parse(["--cwd="], options).cwd, ".");
});
test("negation and boolean values leave the following positional intact", () => {
  for (const [args, answer] of [
    [["--save"], true],
    [["--no-save"], false],
    [["--save=false"], false],
    [["--save", "false"], false],
    [["--no-save", "--save"], true],
  ])
    assert.deepEqual(parse([...args, "public"], options), {
      _: ["public"],
      save: answer,
    });
});
test("aliases, defaults and repeated ordinary values", () => {
  const d = parse.detailed(
    ["-s", "--public-dir", "./pkg/../public", "--flag=a", "--flag=b"],
    { ...options, alias: { save: "s" }, default: { save: false, mode: "dev" } },
  );
  assert.equal(d.argv.save, true);
  assert.equal(d.argv.s, true);
  assert.equal(d.argv.publicDir, "public");
  assert.equal(d.argv["public-dir"], "public");
  assert.deepEqual(d.argv.flag, ["a", "b"]);
  assert.deepEqual(d.defaulted, { mode: true });
  assert.deepEqual(d.aliases.save, ["s"]);
  assert.equal(d.newAliases["public-dir"], true);
});
test("separator preserves a literal tail", () => {
  assert.deepEqual(parse(["init", "--", "--save", "12"], options), {
    _: ["init"],
    "--": ["--save", "12"],
  });
  assert.deepEqual(parse(["init", "--", "--save", "12"]), {
    _: ["init", "--save", "12"],
  });
});
test("paths containing whitespace and non-Latin characters survive parsing", () => {
  const cwd = path.normalize("一/with space");
  assert.equal(parse('init public --cwd "一/with space"', options).cwd, cwd);
  assert.equal(parse(["--cwd", "一/with space"], options).cwd, cwd);
});
test("short groups, dotted names and numeric conversion", () => {
  assert.deepEqual(
    parse(["-ab", "--site.port=8080", "1.5", "0x10", "01", "9007199254740993"]),
    {
      _: [1.5, 16, "01", "9007199254740993"],
      a: true,
      b: true,
      site: { port: 8080 },
    },
  );
  for (const s of ["-3", ".5", "0", "1e-8", "0xff"])
    assert.equal(parse.looksLikeNumber(s), true);
  for (const s of ["01", "0b11", "", "12a"])
    assert.equal(parse.looksLikeNumber(s), false);
});
test("refuse reserved path segments", () => {
  assert.throws(() => parse(["--settings.constructor=3"]), /Reserved/);
  assert.throws(() => parse([], { alias: { save: "__proto__" } }), /Reserved/);
});
