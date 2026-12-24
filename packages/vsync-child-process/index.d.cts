export interface Options {
  cwd?: string;
  env?: Record<string, string>;
  argv0?: string;
  uid?: number;
  gid?: number;
  shell?: boolean | string;
  windowsVerbatimArguments?: boolean;
  windowsHide?: boolean;
  timeout?: number;
  killSignal?: string | number;
}
interface OutputBytes extends Uint8Array {
  toString(encoding?: string, start?: number, end?: number): string;
}
type Bytes = typeof globalThis extends {
  Buffer: { prototype: infer B extends Uint8Array };
}
  ? B
  : OutputBytes;
export interface StdoutEvent {
  type: "stdout";
  data: Bytes;
}
export interface StderrEvent {
  type: "stderr";
  data: Bytes;
}
export interface ExitEvent {
  type: "exit";
  code?: number;
  signal?: string;
}
interface InputStream {
  readonly destroyed: boolean;
  readonly writableEnded: boolean;
  write(
    data: string | Uint8Array,
    callback?: (error?: Error | null) => void,
  ): boolean;
  write(
    data: string,
    encoding: string,
    callback?: (error?: Error | null) => void,
  ): boolean;
  end(callback?: () => void): this;
  end(data: string | Uint8Array, callback?: () => void): this;
  end(data: string, encoding: string, callback?: () => void): this;
}
type Output = StdoutEvent | StderrEvent;
export class SyncChildProcess
  implements Iterator<Output, ExitEvent | undefined>
{
  constructor(command: string, options?: Options);
  constructor(command: string, args: string[], options?: Options);
  readonly stdin: InputStream;
  next(): IteratorResult<Output, ExitEvent | undefined>;
  kill(signal?: string | number): void;
}
