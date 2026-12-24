import { program, Command, Option } from "vcommander";
const root: Command = program.addOption(
  new Option("--lang <locale>").choices(["en", "zh"]),
);
const build = root
  .command("theme")
  .command("build <file>")
  .option("-o, --out <path>");
build.action(async (file: string, opts: { out?: string }, cmd: Command) => {
  const o = cmd.opts<{ out?: string }>();
  return o.out ?? opts.out ?? file;
});
root.hook("postAction", (_, c) => c.name());
// @ts-expect-error only supported action hooks
root.hook("other", () => {});
