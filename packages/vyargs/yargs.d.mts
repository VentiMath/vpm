import create = require("./yargs.cjs");
import type factory = require("./yargs.cjs");
export type Arguments = factory.Arguments;
export type Option = factory.Option;
export type Command = factory.Command;
export default create;
