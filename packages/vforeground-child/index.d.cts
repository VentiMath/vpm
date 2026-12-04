import type exit from 'vsignal-exit';
export interface SpawnOptions {
  cwd?: string | {href:string; protocol:string};
  env?: Record<string,string | undefined>;
  argv0?: string;
  stdio?: string | Array<string | number | {on:Function} | null | undefined>;
  shell?: boolean | string;
  detached?: boolean;
  windowsHide?: boolean;
  windowsVerbatimArguments?: boolean;
  uid?: number;
  gid?: number;
  timeout?: number;
  killSignal?: string | number;
  signal?: {readonly aborted:boolean; addEventListener:Function; removeEventListener:Function};
  serialization?: 'json' | 'advanced';
}
export interface ChildProcess {
  pid?: number;
  stdin: null; stdout: null; stderr: null;
  connected: boolean; killed: boolean;
  exitCode: number | null; signalCode: exit.Signal | null;
  spawnfile: string; spawnargs: string[];
  on(event:string | symbol, listener:(...args:any[])=>void): this;
  once(event:string | symbol, listener:(...args:any[])=>void): this;
  removeListener(event:string | symbol, listener:(...args:any[])=>void): this;
  removeAllListeners(event?:string | symbol): this;
  listenerCount(event:string | symbol): number;
  emit(event:string | symbol, ...args:any[]): boolean;
  kill(signal?:string | number): boolean;
  send(message:any, ...args:any[]): boolean;
  disconnect(): void; ref(): void; unref(): void;
}
export type CleanupResult = void | number | exit.Signal | false;
export type Cleanup = (code:number | null, signal:exit.Signal | null, info:{watchdogPid?:number}) => CleanupResult | Promise<CleanupResult>;
export type Program = string | readonly [string, ...string[]];
export type FgArgs = [Program, Cleanup?] | [Program, SpawnOptions?, Cleanup?] | [string, (readonly string[])?, Cleanup?] | [string, (readonly string[])?, SpawnOptions?, Cleanup?];
export function foregroundChild(program:Program, cleanup?:Cleanup): ChildProcess;
export function foregroundChild(program:Program, options?:SpawnOptions, cleanup?:Cleanup): ChildProcess;
export function foregroundChild(program:string, args?:readonly string[], cleanup?:Cleanup): ChildProcess;
export function foregroundChild(program:string, args?:readonly string[], options?:SpawnOptions, cleanup?:Cleanup): ChildProcess;
export function normalizeFgArgs(args:FgArgs): [string, string[], SpawnOptions, Cleanup];
