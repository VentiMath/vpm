declare function create(
  tokens?: readonly string[],
  cwd?: string,
): create.Command;
declare namespace create {
  interface Arguments {
    _: (string | number)[];
    $0: string;
    [name: string]: unknown;
  }
  interface Option {
    type: "string" | "boolean";
    description?: string;
    describe?: string;
    normalize?: boolean;
    demandOption?: false;
  }
  type Callback = (
    error: Error | null,
    argv: Arguments,
    output: string,
  ) => void;
  type Result = Arguments | Promise<Arguments>;
  interface Command {
    scriptName(name: string): this;
    usage(text: string): this;
    command(
      id: string,
      description: string,
      builder: (scope: Command) => void,
      handler: (argv: Arguments) => unknown,
    ): this;
    example(text: string): this;
    option(key: string, spec: Option): this;
    positional(key: string, spec: Option): this;
    exitProcess(enabled: boolean): this;
    demandCommand(minimum?: number): this;
    wrap(columns: number): this;
    help(enabled?: boolean): this;
    version(version?: string | false): this;
    locale(tag: string): this;
    parse(args?: readonly string[], callback?: Callback): Result;
    readonly argv: Result;
  }
}
export = create;
