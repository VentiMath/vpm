declare function pkgDir(cwd?: string): Promise<string | null>;
declare namespace pkgDir {
  function sync(cwd?: string): string | null;
}
export = pkgDir;
