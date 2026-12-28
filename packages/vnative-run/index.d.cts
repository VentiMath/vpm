export interface Host {
  readonly home: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  exec(tool: string, args: string[], timeout?: number): Promise<string>;
  start(tool: string, args: string[]): Promise<void>;
  entries(directory: string): Promise<string[]>;
  read(file: string): Promise<Uint8Array>;
  sleep(ms: number): Promise<void>;
}
export declare function run(
  argv: readonly string[],
  host?: Host,
): Promise<string>;
