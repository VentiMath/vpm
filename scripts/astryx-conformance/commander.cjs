"use strict";
const a = require("node:assert/strict"),
  { createRequire } = require("node:module"),
  path = require("node:path");
const reference = require("commander"),
  candidate = process.env.VPM_LEAF_INSTALL
    ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, "package.json"))(
        "vcommander",
      )
    : require("../../packages/vcommander");
function setup({ Command, Option }, trace) {
  const root = new Command("tool")
    .configureOutput({
      getOutHelpWidth: () => 80,
      writeOut: (v) => trace.push(["out", v]),
      writeErr: (v) => trace.push(["err", v]),
    })
    .exitOverride()
    .version("2.0")
    .option("--json", "Structured output")
    .addOption(
      new Option("--lang <locale>", "Language").choices(["en", "zh", "dense"]),
    )
    .addOption(
      new Option("--detail <level>", "Verbosity")
        .choices(["full", "compact", "brief"])
        .default("full"),
    )
    .addHelpCommand("help", "List commands");
  const record = function (...args) {
    const cmd = args.pop();
    trace.push([
      "action",
      cmd.name(),
      cmd.args,
      cmd.processedArgs,
      args,
      root.opts(),
    ]);
  };
  root
    .hook("preAction", (base, c) => {
      trace.push(["pre", base.name(), c.name()]);
    })
    .hook("postAction", (base, c) => {
      trace.push(["post", base.name(), c.name()]);
    })
    .action(record);
  root
    .command("search <text>")
    .description("Search")
    .option("--limit <n>", "Limit")
    .option("--detail", "Details")
    .action(record);
  root
    .command("template [name] [path]")
    .option("-f, --overwrite")
    .action(record)
    .command("get")
    .requiredOption("--id <id>")
    .action(record);
  root
    .command("theme")
    .description("Manage themes")
    .command("build <file>")
    .option("-o, --out <path>", "CSS destination")
    .action(record);
  root
    .command("upgrade")
    .option("--integration <pkg>", "Include", (v, p) => p.concat(v), [])
    .option("--no-report")
    .option("-f, --force", "Force", false)
    .action(record);
  root
    .command("init")
    .option("--agent-docs-path <path...>", "Paths")
    .action(record);
  root
    .command("sync [platform]")
    .option("--deployment")
    .option("--inline", "Source maps", false)
    .action(record);
  root
    .command("run [platform]")
    .addOption(new Option("--json").hideHelp())
    .action(record);
  root.command("telemetry [on|off]", { hidden: true }).action(record);
  return root;
}
function run(api, words) {
  const trace = [],
    root = setup(api, trace);
  try {
    root.parse(words, { from: "user" });
  } catch (e) {
    if (!(e instanceof api.CommanderError)) throw e;
    trace.push([e.exitCode, e.code, e.message]);
  }
  return trace;
}
const inputs = [
  "",
  "--version",
  "help",
  "help theme",
  "theme",
  "theme build",
  "theme build a -o",
  "theme build a -ofile",
  "template get",
  "template get --id=1",
  "template -f example ./dest",
  "init --agent-docs-path one two --agent-docs-path three",
  "init --agent-docs-path=a b",
  "upgrade --integration a --integration b --no-report -f",
  "search",
  "search -- --json",
  "search foo --limit -1",
  "search foo --detail",
  "--detail=other",
  "--unknown",
  "--lang",
  "sync ios --deployment",
  "sync android --inline",
  "run --json ios",
  "telemetry on",
].map((s) => (s ? s.split(" ") : []));
for (const sub of [
  "search",
  "theme",
  "template",
  "template get",
  "upgrade",
  "init",
  "sync",
  "run",
  "theme build",
])
  inputs.push([...sub.split(" "), "--help"]);
for (const before of [[], ["--json"], ["--detail", "compact"], ["--lang=zh"]])
  for (const after of [[], ["--json"], ["--lang", "en"], ["--detail=brief"]]) {
    for (const cmd of [
      ["search", "paper", "--limit", "5"],
      ["template", "sample"],
      ["template", "get", "--id", "demo"],
      ["theme", "build", "src/theme.ts", "--out=out.css"],
      ["upgrade", "--force"],
      ["init", "--agent-docs-path", "docs a", "b"],
      ["sync", "ios"],
    ])
      inputs.push([...before, ...cmd, ...after]);
  }
for (const words of inputs) {
  const expected = run(reference, words),
    actual = run(candidate, words);
  try {
    a.deepEqual(actual, expected);
  } catch (e) {
    console.error("Arguments", words);
    throw e;
  }
}
console.log(
  inputs.length + " command dispatch, help, error and hook comparisons passed",
);
