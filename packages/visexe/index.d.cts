declare function isexe(path: string, options?: isexe.IsexeOptions): Promise<boolean>;
declare function isexe(path: string, callback: isexe.Callback): void;
declare function isexe(path: string, options: isexe.IsexeOptions, callback: isexe.Callback): void;
declare namespace isexe {
  interface IsexeOptions {
    ignoreErrors?: boolean;
    uid?: number;
    gid?: number;
    groups?: number[];
    pathExt?: string;
  }
  type Callback = (error: Error | null, executable?: boolean) => void;
  interface Platform {
    isexe(path: string, options?: IsexeOptions): Promise<boolean>;
    sync(path: string, options?: IsexeOptions): boolean;
  }
  const isexe: Platform['isexe'];
  function sync(path: string, options?: IsexeOptions): boolean;
  const posix: Platform;
  const win32: Platform;
}
export = isexe;
