"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const {
  Command,
  Option,
  CommanderError,
  InvalidArgumentError,
  program,
} = require("vcommander");
function tool() {
  return new Command("tool")
    .exitOverride()
    .configureOutput({ writeErr() {}, writeOut() {} });
}
test("nested async actions run after ancestor hooks and before cleanup", async () => {
  const root = tool().option("--json"),
    c = root
      .command("theme")
      .command("build <file>")
      .option("-o, --out <path>");
  const calls = [];
  for (const cmd of [root, c]) {
    cmd.hook("preAction", async (self, leaf) => {
      await Promise.resolve();
      a.equal(leaf, c);
      calls.push("before " + self.name());
    });
    cmd.hook("postAction", (self) => calls.push("after " + self.name()));
  }
  c.action(async function (file, opts, cmd) {
    a.equal(cmd, c);
    a.equal(this, c);
    a.equal(file, "src/theme.ts");
    a.equal(opts.out, "theme.css");
    a.ok(root.opts().json);
    await Promise.resolve();
    calls.push("run");
  });
  const argv = [
    "node",
    "bin",
    "theme",
    "build",
    "src/theme.ts",
    "-otheme.css",
    "--json",
  ];
  a.equal(await root.parseAsync(argv), root);
  a.deepEqual(calls, [
    "before tool",
    "before build",
    "run",
    "after build",
    "after tool",
  ]);
  a.equal(argv[5], "-otheme.css");
});
test("a rejected action propagates without starting post actions", async () => {
  let post = false;
  const root = tool().hook("postAction", () => (post = true));
  root.command("sync [platform]").action(async () => {
    throw Error("sync stopped");
  });
  await a.rejects(
    root.parseAsync(["sync", "ios"], { from: "user" }),
    /sync stopped/,
  );
  a.equal(post, false);
});
test("hidden commands and flags stay out of help but remain addressable", () => {
  const root = tool(),
    t = root
      .command("private", { hidden: true })
      .addOption(new Option("--debug").hideHelp());
  a.doesNotMatch(root.helpInformation(), /private/);
  a.doesNotMatch(t.helpInformation(), /debug/);
  root.parse(["private", "--debug"], { from: "user" });
  a.ok(t.opts().debug);
});
test("cli input never becomes an undeclared attribute", () => {
  const root = tool().option("--foo-bar <v>");
  a.throws(() => root.parse(["--constructor", "a"], { from: "user" }), {
    code: "commander.unknownOption",
  });
  a.deepEqual(root.opts(), {});
  const other = tool().option("--__proto__ <v>");
  other.parse(["--__proto__", "value"], { from: "user" });
  a.equal(other.opts().__proto__, "value");
  a.equal(Object.getPrototypeOf(other.opts()), Object.prototype);
});
test("a required flag cannot be replaced by a default positional value", () => {
  const root = tool();
  root.command("get").requiredOption("--id <id>");
  a.throws(
    () => root.parse(["get", "x"], { from: "user" }),
    (e) =>
      e instanceof CommanderError &&
      e.exitCode === 1 &&
      e.code === "commander.missingMandatoryOptionValue",
  );
});
test("option coercion and repeatable path flags stay separate", () => {
  const root = tool()
    .option("-a")
    .option("-b")
    .option("--docs <path...>")
    .option("--count <n>", "count", (n) => {
      if (!Number.isInteger(+n))
        throw new InvalidArgumentError("expected integer");
      return +n;
    });
  root.parse(["-ab", "--docs", "a", "b", "--docs", "c", "--count=2"], {
    from: "user",
  });
  a.deepEqual(root.opts(), {
    a: true,
    b: true,
    docs: ["a", "b", "c"],
    count: 2,
  });
  a.throws(() => root.parse(["--count=x"], { from: "user" }), {
    code: "commander.invalidArgument",
  });
});
test("root actions see unknown commands and arguments after -- verbatim", () => {
  const r = tool().option("--json");
  let result;
  r.action((opts, cmd) => (result = cmd.args));
  r.parse(["unknown", "--", "--json"], { from: "user" });
  a.deepEqual(result, ["unknown", "--json"]);
  a.equal(r.opts().json, undefined);
});
test("the shared instance has the same identity under import and require", async () => {
  a.equal((await import("vcommander")).program, program);
  const root = tool();
  const cmd = root
    .command("push [platform]")
    .alias("sync")
    .option("--inline", "inline", false);
  root.parse(["sync", "android"], { from: "user" });
  a.deepEqual(cmd.processedArgs, ["android"]);
  a.equal(cmd.getOptionValueSource("inline"), "default");
});
