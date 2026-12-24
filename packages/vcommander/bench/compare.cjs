"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/astryx-conformance/",
  upstream = "commander",
  vpm = "vcommander";
function measure(name, build, expected) {
  return {
    name,
    make(line) {
      return build(
        require(
          line === upstream
            ? path.resolve(root, fixture, "node_modules", upstream)
            : root,
        ),
      );
    },
    validate(result) {
      a.equal(result, expected);
    },
  };
}
const cases = [
  measure(
    "Register a CLI and route a theme build",
    ({ Command, Option }) => {
      const argv = [
        "node",
        "tool",
        "theme",
        "build",
        "file.ts",
        "-o",
        "out.css",
        "--json",
      ];
      return () => {
        const cli = new Command("tool")
          .version("1")
          .option("--json")
          .addOption(
            new Option("--detail <level>")
              .choices(["full", "brief"])
              .default("full"),
          );
        let result;
        cli
          .command("theme")
          .command("build <file>")
          .option("-o, --out <path>")
          .action((file, opts) => {
            if (cli.opts().json) result = file + " " + opts.out;
          });
        cli.parse(argv);
        return result;
      };
    },
    "file.ts out.css",
  ),
  measure(
    "Register and parse platform sync",
    ({ Command }) =>
      () => {
        const cli = new Command("cap");
        let result;
        cli
          .command("sync [platform]")
          .option("--deployment")
          .option("--inline", "Embed maps", false)
          .action((platform, options) => {
            if (!options.inline && options.deployment) result = platform;
          });
        cli.parse(["node", "cap", "sync", "ios", "--deployment"]);
        return result;
      },
    "ios",
  ),
  measure(
    "Render command help",
    ({ Command }) => {
      const root = new Command("tool")
        .configureOutput({ getOutHelpWidth: () => 80 })
        .description("Build project assets")
        .option("--json", "Structured output");
      root
        .command("search <term>")
        .description("Search components")
        .option("--limit <n>");
      root.command("theme").description("Project themes");
      return () => root.helpInformation().includes("Search components");
    },
    true,
  ),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
