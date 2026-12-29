export type Path =
  | string
  | Uint8Array
  | { readonly href: string; readonly protocol: string };
export interface FileError extends Error {
  code?: string;
  path?: string;
}
export type Callback<T> = (error: FileError | null, value: T) => void;
export type Done = (error: FileError | null) => void;
export interface Bytes extends Uint8Array {
  toString(encoding?: string, start?: number, end?: number): string;
}
export interface Entry {
  isFile(): boolean;
  isDirectory(): boolean;
  isSymbolicLink(): boolean;
}
export interface Stat extends Entry {
  size: number;
  mtime: Date;
  mtimeMs: number;
  mode: number;
}
export interface Dirent extends Entry {
  name: string;
  parentPath: string;
}
type Text = string | { encoding: string; flag?: string };
type Data = string | Uint8Array;
type ReadCallback = (
  error: FileError | null,
  bytes: number,
  buffer: Uint8Array,
) => void;
export function gracefulify<T extends object>(fileSystem: T): T;
export function access(file: Path, callback: Done): void;
export function access(file: Path, mode: number, callback: Done): void;
export function existsSync(file: Path): boolean;
export function readFile(file: Path | number, callback: Callback<Bytes>): void;
export function readFile(
  file: Path | number,
  options: Text,
  callback: Callback<string>,
): void;
export function readFileSync(file: Path | number): Bytes;
export function readFileSync(file: Path | number, options: Text): string;
export function writeFile(
  file: Path | number,
  data: Data,
  callback: Done,
): void;
export function writeFile(
  file: Path | number,
  data: Data,
  options: Text,
  callback: Done,
): void;
export const appendFile: typeof writeFile;
export function writeFileSync(
  file: Path | number,
  data: Data,
  options?: Text,
): void;
export function copyFile(source: Path, destination: Path, callback: Done): void;
export function copyFile(
  source: Path,
  destination: Path,
  flags: number,
  callback: Done,
): void;
export function readdir(dir: Path, callback: Callback<string[]>): void;
export function readdir(
  dir: Path,
  options: { withFileTypes: true },
  callback: Callback<Dirent[]>,
): void;
export function readdirSync(dir: Path): string[];
export function stat(file: Path, callback: Callback<Stat>): void;
export const lstat: typeof stat;
export function readlink(file: Path, callback: Callback<string>): void;
export function open(
  file: Path,
  flags: string | number,
  callback: Callback<number>,
): void;
export function open(
  file: Path,
  flags: string | number,
  mode: number,
  callback: Callback<number>,
): void;
export function close(fd: number, callback: Done): void;
export function closeSync(fd: number): void;
export function read(
  fd: number,
  buffer: Uint8Array,
  offset: number,
  length: number,
  pos: number | null,
  callback: ReadCallback,
): void;
export function readSync(
  fd: number,
  buffer: Uint8Array,
  offset: number,
  length: number,
  pos: number | null,
): number;
export function write(
  fd: number,
  data: string,
  callback: (err: FileError | null, bytes: number, data: string) => void,
): void;
