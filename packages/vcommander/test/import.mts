import cli, { createCommand, CommanderError } from "vcommander";
const root = createCommand().addOption(new cli.Option("--json"));
root.exitOverride((err: CommanderError) => {
  throw err;
});
await root.parseAsync(["--json"], { from: "user" });
