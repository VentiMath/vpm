import create = require("./yargs.cjs");
declare const yargs: typeof create & create.Command;
export = yargs;
