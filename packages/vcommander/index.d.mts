export class CommanderError extends Error {
  constructor(exitCode: number, code: string, message: string);
  exitCode: number;
  code: string;
}
export class InvalidArgumentError extends CommanderError {
  constructor(message: string);
}
export class Argument {
  constructor(pattern: string, description?: string);
  name(): string;
  required: boolean;
  variadic: boolean;
  description: string;
  defaultValue?: unknown;
}
export type OptionValues = Record<string, any>;
type Parser<T> = (value: string, previous: T) => T;
export class Option {
  constructor(flags: string, description?: string);
  flags: string;
  description: string;
  short?: string;
  long?: string;
  negate: boolean;
  mandatory: boolean;
  required: boolean;
  optional: boolean;
  variadic: boolean;
  hidden: boolean;
  defaultValue?: unknown;
  argChoices?: string[];
  name(): string;
  attributeName(): string;
  isBoolean(): boolean;
  default(value: unknown, description?: string): this;
  argParser<T>(fn: Parser<T>): this;
  choices(values: readonly string[]): this;
  hideHelp(hide?: boolean): this;
  makeOptionMandatory(required?: boolean): this;
}
export interface OutputConfiguration {
  writeOut?: (text: string) => void;
  writeErr?: (text: string) => void;
  getOutHelpWidth?: () => number | undefined;
}
export interface ParseOptions {
  from?: "user" | "node" | "eval";
}
interface Flag<T> {
  (
    flags: string,
    description?: string,
    value?: string | boolean | number | readonly string[],
  ): T;
  <V>(flags: string, description: string, fn: Parser<V>, value?: V): T;
}
export class Command {
  constructor(name?: string);
  parent: Command | null;
  commands: Command[];
  options: Option[];
  registeredArguments: Argument[];
  args: string[];
  rawArgs: string[];
  processedArgs: unknown[];
  name(): string;
  name(name: string): this;
  description(): string;
  description(text: string): this;
  aliases(): string[];
  aliases(names: string[]): this;
  alias(): string | undefined;
  alias(name: string): this;
  version(): string | undefined;
  version(value: string, flags?: string, description?: string): this;
  command(spec: string, config?: { hidden?: boolean }): Command;
  argument(spec: string, description?: string, defaultValue?: unknown): this;
  arguments(spec: string): this;
  option: Flag<this>;
  requiredOption: Flag<this>;
  addOption(option: Option): this;
  opts<T extends OptionValues = OptionValues>(): T;
  optsWithGlobals<T extends OptionValues = OptionValues>(): T;
  getOptionValueSource(key: string): "default" | "cli" | undefined;
  action(fn: (this: this, ...args: any[]) => unknown): this;
  hook(
    name: "preAction" | "postAction",
    fn: (cmd: this, leaf: Command) => unknown,
  ): this;
  exitOverride(fn?: (error: CommanderError) => void): this;
  configureOutput(): OutputConfiguration;
  configureOutput(io: OutputConfiguration): this;
  addHelpCommand(name?: string | false, description?: string): this;
  addHelpText(
    position: "before" | "after" | "beforeAll" | "afterAll",
    text: string | ((opts: { command: Command; error: boolean }) => string),
  ): this;
  showHelpAfterError(show?: boolean): this;
  usage(): string;
  usage(value: string): this;
  helpInformation(): string;
  outputHelp(options?: { error?: boolean }): void;
  help(options?: { error?: boolean }): never;
  parse(argv?: readonly string[], opts?: ParseOptions): this;
  parseAsync(argv?: readonly string[], opts?: ParseOptions): Promise<this>;
}
export const program: Command;
export function createCommand(name?: string): Command;
export function createOption(flags: string, description?: string): Option;
declare const api: {
  Command: typeof Command;
  Argument: typeof Argument;
  Option: typeof Option;
  CommanderError: typeof CommanderError;
  InvalidArgumentError: typeof InvalidArgumentError;
  program: Command;
  createCommand: typeof createCommand;
  createOption: typeof createOption;
};
export default api;
