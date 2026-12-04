/** Extract a command; bare env without an argument returns undefined. */
declare function shebangCommand(source?: string): string | null | undefined;
export = shebangCommand;
