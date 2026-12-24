# vcommander

Command routing for the Astryx CLI and Capacitor mobile tooling. This
independent implementation targets the Commander 12.1.0 API used by those
callers. It has no runtime dependencies.

~~~js
import { Command, Option } from "vcommander"

const cli = new Command("assets").option("--json", "Structured output")
cli.addOption(new Option("--detail <level>").choices(["brief", "full"]))
cli.command("theme").command("build <file>")
  .option("-o, --out <path>")
  .action(async (file, options) => {
    console.log({ file, output: options.out, json: cli.opts().json })
  })
await cli.parseAsync()
~~~

Each command consumes its own flags before handing the rest to a child.
This preserves the root's valued option when a child registers a boolean
with the same name. Arguments after a double dash are literal. Use a new
command tree for each independent invocation. Async callers should await
parseAsync so errors propagate through their own error handler.

The package supports command metadata, help, version, custom output,
exitOverride, pre-action and post-action hooks, choices, negative flags,
repeatable parsers and variadic paths. It exports a shared program for
Capacitor. It does not implement external executable subcommands,
environment option sources, shell completion or typo suggestions.
The separate Commander 8 copy under KaTeX is outside this target.

[Caller checks](../../scripts/astryx-conformance) compare routing and
diagnostics. [Benchmarks](bench/results) measure command setup, parsing and
help output. They exclude filesystem writes and mobile builds.
