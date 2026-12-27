import yargs, { type Command } from "vyargs";
import create, { type Arguments } from "vyargs/yargs";
const app: Command = create(["init"]).usage("$0 init").demandCommand();
const args: Arguments = await app.parse();
yargs.help();
void args;
