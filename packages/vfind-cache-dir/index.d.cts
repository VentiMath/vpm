declare namespace findCacheDir {
  interface Options {
    name: string;
    cwd?: string;
    files?: string | readonly string[];
    create?: boolean;
    thunk?: boolean;
  }
  type Join = (...parts: string[]) => string;
}
declare function findCacheDir(
  options: findCacheDir.Options & { thunk: true },
): findCacheDir.Join | null;
declare function findCacheDir(
  options: findCacheDir.Options & { thunk?: false },
): string | null;
declare function findCacheDir(
  options: findCacheDir.Options,
): string | findCacheDir.Join | null;
export = findCacheDir;
