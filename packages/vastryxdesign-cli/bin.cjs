#!/usr/bin/env node
"use strict";
const { Command, Option } = require("vcommander");
const { version, execute } = require("./index.cjs");
const format = require("./text.cjs");
const root = new Command("vastryxdesign-cli")
  .description("Explore Astryx " + version + " and update project files.")
  .option("--json", "Print structured results")
  .version(version)
  .exitOverride();
const commands = {
  build: "Choose a page, blocks and components for an idea",
  component: "List components or read named components and their props",
  hook: "List hooks or read named hooks",
  docs: "Read a topic and optionally a section, e.g. docs tokens",
  template: "Show a page or block, or copy it to a project destination",
  theme:
    "Read the guide, create a template, build CSS, list, add or use Neutral",
  upgrade:
    "Preview the supported Astryx upgrades or apply them to source files",
  search: "Search across all reference material",
  doctor: "Inspect package.json and optional TSX files without executing them",
};
function json() {
  return (
    root.opts().json ||
    process.argv
      .slice(
        2,
        process.argv.includes("--") ? process.argv.indexOf("--") : undefined,
      )
      .includes("--json")
  );
}
function emit(record) {
  console.log(json() ? JSON.stringify(record) : format(record));
}
for (const [name, description] of Object.entries(commands)) {
  const cmd = root.command(name + " [args...]").description(description);
  if (["template", "hook", "docs", "component"].includes(name))
    cmd.option("--list", "List available entries");
  if (name === "upgrade") {
    cmd
      .option("--from <version>", "Starting core version, e.g. 0.1.2")
      .option("--apply", "Write reviewed changes")
      .option("--path <directory>", "Source directory (default src)")
      .option("--list", "List available migrations")
      .option("--codemod <name>", "Select one rule")
      .option("--skip-codemod <names...>", "Exclude rules by name");
  }
  if (name === "theme")
    cmd
      .option("--name <slug>", "Name for theme template")
      .option("-o, --out <file>", "Output CSS path for theme build")
      .option(
        "-c, --check",
        "Check generated theme files without writing them",
      );
  if (name === "template" || name === "theme")
    cmd.option("-f, --overwrite", "Replace an existing template");
  if (name === "template") {
    cmd.option("--skeleton", "Print the layout outline");
    cmd.addOption(new Option("--type <kind>").choices(["page", "block"]));
  }
  if (name === "component") cmd.option("--props", "Show only prop definitions");
  if (name === "search")
    cmd.option("--limit <count>", "Number of results from 1 to 100");
  cmd.action((args, options) => {
    if (options.list && args.length)
      throw new RangeError("--list takes no names");
    if (options.skeleton && !args.length)
      throw new RangeError("--skeleton requires a template name");
    emit(execute(name, args, options));
  });
}
try {
  const args = process.argv.slice(2);
  if (json() && args.some((x) => x === "--help" || x === "-h")) {
    const name = args.find((x) => !x.startsWith("-"));
    if (name && !Object.hasOwn(commands, name))
      throw new RangeError("Unknown command " + name);
    console.log(
      JSON.stringify({
        apiVersion: 1,
        type: "help",
        data: {
          command: "vastryxdesign-cli" + (name ? " " + name : ""),
          description: commands[name] || root.description(),
          commands,
        },
      }),
    );
  } else root.parse(args.length ? args : ["--help"], { from: "user" });
} catch (error) {
  if (error.exitCode !== 0) {
    if (json())
      console.log(
        JSON.stringify({
          apiVersion: 1,
          type: "error",
          error: { message: error.message },
        }),
      );
    else if (!error.code?.startsWith("commander."))
      console.error(error.message);
    process.exitCode = 1;
  }
}
