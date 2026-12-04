declare function spawn(command: string, args?: readonly string[], options?: spawn.SpawnOptions): spawn.ChildProcess;
declare function spawn(command: string, options?: spawn.SpawnOptions): spawn.ChildProcess;
declare namespace spawn {
  const spawn: SpawnFunction;
  const sync: typeof spawnSync;
  type Listener = (...args: any[]) => void;
  interface EventSource {
    on(event: string | symbol, listener: Listener): this;
    once(event: string | symbol, listener: Listener): this;
    off(event: string | symbol, listener: Listener): this;
    removeListener(event: string | symbol, listener: Listener): this;
    removeAllListeners(event?: string | symbol): this;
    emit(event: string | symbol, ...args: any[]): boolean;
  }
  interface Readable extends EventSource, AsyncIterable<any> {
    setEncoding(encoding: string): this;
    pipe<T>(destination: T, options?: {end?: boolean}): T;
    resume(): this;
    pause(): this;
    destroy(error?: Error): this;
  }
  interface Writable extends EventSource {
    write(chunk: any, ...args: any[]): boolean;
    end(...args: any[]): this;
    destroy(error?: Error): this;
  }
  interface ByteArray extends Uint8Array { toString(encoding?: string, start?: number, end?: number): string }
  interface SpawnOptions {
    cwd?: string | {href: string; protocol: string};
    env?: Record<string, string | undefined>;
    argv0?: string;
    stdio?: string | Array<string | number | {on: Function} | null | undefined>;
    shell?: boolean | string;
    detached?: boolean;
    windowsHide?: boolean;
    windowsVerbatimArguments?: boolean;
    uid?: number;
    gid?: number;
    timeout?: number;
    killSignal?: string | number;
    signal?: {readonly aborted: boolean; addEventListener: Function; removeEventListener: Function};
    serialization?: 'json' | 'advanced';
  }
  interface SpawnSyncOptions extends SpawnOptions {
    encoding?: string | null;
    input?: string | ArrayBufferView;
    maxBuffer?: number;
  }
  interface ChildProcess extends EventSource {
    stdin: Writable | null;
    stdout: Readable | null;
    stderr: Readable | null;
    stdio: Array<Writable | Readable | null>;
    pid?: number;
    connected: boolean;
    killed: boolean;
    exitCode: number | null;
    signalCode: string | null;
    spawnargs: string[];
    spawnfile: string;
    kill(signal?: string | number): boolean;
    ref(): void;
    unref(): void;
    disconnect(): void;
    send(message: any, ...args: any[]): boolean;
  }
  interface SpawnSyncReturns<T> {
    pid: number;
    output: Array<T | null>;
    stdout: T | null;
    stderr: T | null;
    status: number | null;
    signal: string | null;
    error?: Error & {code?: string; errno?: number; syscall?: string; path?: string; spawnargs?: string[]};
  }
  function spawnSync(command: string, args: readonly string[], options: SpawnSyncOptions & {encoding: 'utf8' | 'utf-8' | 'ascii' | 'hex' | 'base64' | 'base64url' | 'latin1' | 'binary' | 'utf16le' | 'utf-16le' | 'ucs2' | 'ucs-2'}): SpawnSyncReturns<string>;
  function spawnSync(command: string, options: SpawnSyncOptions & {encoding: 'utf8' | 'utf-8' | 'ascii' | 'hex' | 'base64' | 'base64url' | 'latin1' | 'binary' | 'utf16le' | 'utf-16le' | 'ucs2' | 'ucs-2'}): SpawnSyncReturns<string>;
  function spawnSync(command: string, args?: readonly string[], options?: SpawnSyncOptions & {encoding?: null | 'buffer'}): SpawnSyncReturns<ByteArray>;
  function spawnSync(command: string, options?: SpawnSyncOptions & {encoding?: null | 'buffer'}): SpawnSyncReturns<ByteArray>;
  function spawnSync(command: string, args: readonly string[], options: SpawnSyncOptions): SpawnSyncReturns<ByteArray | string>;
  function spawnSync(command: string, options: SpawnSyncOptions): SpawnSyncReturns<ByteArray | string>;
  interface SpawnFunction {
    (command: string, args?: readonly string[], options?: SpawnOptions): ChildProcess;
    (command: string, options?: SpawnOptions): ChildProcess;
    spawn: SpawnFunction;
    spawnSync: typeof spawnSync;
    sync: typeof spawnSync;
  }
}
export = spawn;
