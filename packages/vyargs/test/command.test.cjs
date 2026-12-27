"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const create = require("vyargs/yargs");
function inspect(app, tokens) {
  let observed;
  app.parse(tokens, (error, args, output) => {
    observed = { error, args, output };
  });
  return observed;
}
test("factory and default exports in both module formats", async () => {
  assert.equal((await import("vyargs/yargs")).default, create);
  const entry = require("vyargs");
  assert.equal((await import("vyargs")).default, entry);
  assert.deepEqual(entry(["init"]).argv._, ["init"]);
});
test("lazy command-local builder, repeatable and independent of other commands", () => {
  const calls = [];
  const p = create(["init", "public"])
    .scriptName("worker")
    .command(
      "init",
      "setup",
      (c) => {
        calls.push("build");
        c.option("save", { type: "boolean" }).example("$0 init");
      },
      (a) => calls.push(a._[1]),
    )
    .command(
      "test",
      "tests",
      () => {},
      () => calls.push("test"),
    );
  assert.deepEqual(calls, []);
  assert.deepEqual(p.argv._, ["init", "public"]);
  const h = inspect(p, ["init", "--help"]);
  assert.match(h.output, /--save/);
  assert.equal(h.output.split("worker init").length, 3);
  assert.doesNotMatch(inspect(p, ["test", "--help"]).output, /--save/);
  assert.deepEqual(calls, ["build", "public", "build"]);
});
test("last normalized directory and positional separator", () => {
  const p = create([
    "init",
    "x",
    "--cwd",
    "old",
    "--cwd",
    "a/../b",
    "--",
    "--help",
    "23",
  ]);
  const a = p.command(
    "init",
    "",
    (c) => c.option("cwd", { type: "string", normalize: true }),
    () => {},
  ).argv;
  assert.equal(a.cwd, "b");
  assert.deepEqual(a._, ["init", "x", "--help", 23]);
});
test("version discovery starts at the supplied directory", () => {
  const path = require("node:path");
  const p = create([], path.dirname(require.resolve("vyargs/package.json")));
  assert.equal(inspect(p, ["--version"]).output, "17.7.2");
  assert.equal(
    inspect(p.version("override"), ["--version"]).output,
    "override",
  );
});
test("localized help, error and no handler on invalid usage", () => {
  const p = create()
    .scriptName("worker")
    .locale("fr-CA")
    .demandCommand()
    .command("init", "one", () => {}, assert.fail);
  const { error, output } = inspect(p, []);
  assert.ok(error);
  assert.match(output, /Commandes/);
  assert.ok(output.endsWith(error.message));
  assert.doesNotMatch(inspect(p.locale("en"), ["--help"]).output, /Commandes/);
});
test("async initialization finishes before callback and rejection propagates", async () => {
  let ready = false;
  const p = create(["init"]).command(
    "init",
    "",
    () => {},
    async () => {
      await Promise.resolve();
      ready = true;
    },
  );
  await p.parse(undefined, () => assert.ok(ready));
  await assert.rejects(
    p.command(
      "init",
      "",
      () => {},
      async () => {
        throw new Error("aborted");
      },
    ).argv,
    /aborted/,
  );
});
test("real singleton consumes process arguments and reports usage errors", () => {
  const { spawnSync } = require("node:child_process");
  function run(...args) {
    const script =
      'require("vyargs").scriptName("worker").command("init","initialize",c=>c.option("save",{type:"boolean"}),a=>console.log(a._[1],a.save)).demandCommand().help().argv';
    return spawnSync(process.execPath, ["-e", script, "worker", ...args], {
      cwd: __dirname,
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "en" },
    });
  }
  assert.equal(run("init", "public", "--save").stdout.trim(), "public true");
  const bad = run();
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Not enough/);
  const help = run("init", "--help");
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--save/);
});
