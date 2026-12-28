import cross = require("vcross-spawn");
export const ERROR_COMMAND_NOT_FOUND: "ERR_SUBPROCESS_COMMAND_NOT_FOUND";
export const ERROR_NON_ZERO_EXIT: "ERR_SUBPROCESS_NON_ZERO_EXIT";
export const ERROR_SIGNAL_EXIT: "ERR_SUBPROCESS_SIGNAL_EXIT";
export const TILDE_PATH_REGEX: RegExp;
export function convertPATH(value?: string): string;
export function expandTildePath(dir: string): string;
export interface WhichOptions {
  PATH?: string;
  PATHEXT?: string;
}
export function findExecutables(
  program: string,
  options?: WhichOptions,
): Promise<string[]>;
export function which(program: string, options?: WhichOptions): Promise<string>;
export type SubprocessOptions = cross.SpawnOptions;
export const spawn: typeof cross.spawn;
export function fork(
  file: string,
  args?: readonly string[],
  options?: SubprocessOptions & {
    execPath?: string;
    execArgv?: string[];
    silent?: boolean;
  },
): cross.ChildProcess;
export class SubprocessError extends Error {
  readonly name: "SubprocessError";
  code?:
    | typeof ERROR_COMMAND_NOT_FOUND
    | typeof ERROR_NON_ZERO_EXIT
    | typeof ERROR_SIGNAL_EXIT;
  exitCode?: number;
  signal?: string;
  output?: string;
}
export class Subprocess {
  constructor(
    program: string,
    args?: readonly string[],
    options?: SubprocessOptions,
  );
  name: string;
  readonly args: readonly string[];
  get options(): Readonly<SubprocessOptions>;
  spawn(options?: SubprocessOptions): cross.ChildProcess;
  run(): Promise<void> & { p: cross.ChildProcess };
  output(): Promise<string>;
  combinedOutput(): Promise<string>;
}
