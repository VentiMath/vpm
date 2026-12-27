import type { Stat, mkdirp, readFile, writeFile, remove } from "vfs-extra";
export { mkdirp, readFile, writeFile, remove } from "vfs-extra";
export function readdir(path: string): Promise<string[]>;
export interface WalkerItem {
  path: string;
  stats: Stat;
}
export interface WalkerOptions {
  readonly pathFilter?: (relativePath: string) => boolean;
}
export interface ReaddirPOptions {
  readonly filter?: (item: WalkerItem) => boolean;
  readonly onError?: (error: Error) => void;
  readonly walkerOptions?: WalkerOptions;
}
export function readdirp(
  root: string,
  options?: ReaddirPOptions,
): Promise<string[]>;
export function statSafe(path: string): Promise<Stat | undefined>;
export function readdirSafe(path: string): Promise<string[]>;
export function pathAccessible(path: string, mode: number): Promise<boolean>;
export function pathExists(path: string): Promise<boolean>;
export function pathReadable(path: string): Promise<boolean>;
export function pathWritable(path: string): Promise<boolean>;
export function pathExecutable(path: string): Promise<boolean>;
export function isExecutableFile(path: string): Promise<boolean>;
declare const api: {
  mkdirp: typeof mkdirp;
  readFile: typeof readFile;
  readdir: typeof readdir;
  writeFile: typeof writeFile;
  remove: typeof remove;
  readdirp: typeof readdirp;
  statSafe: typeof statSafe;
  readdirSafe: typeof readdirSafe;
  pathAccessible: typeof pathAccessible;
  pathExists: typeof pathExists;
  pathReadable: typeof pathReadable;
  pathWritable: typeof pathWritable;
  pathExecutable: typeof pathExecutable;
  isExecutableFile: typeof isExecutableFile;
};
export default api;
