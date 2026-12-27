import yargs = require("vyargs");
import create = require("vyargs/yargs");
const app: create.Command = yargs;
const result: create.Result = app
  .command(
    "init",
    "test",
    (child) =>
      child.positional("publicDir", {
        type: "string",
        normalize: true,
        demandOption: false,
      }),
    (args) => args._[1],
  )
  .help().argv;
void result;
// @ts-expect-error unsupported option kind
create().option("list", { type: "array" });
