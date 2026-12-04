declare function which(command: string, options: which.Options & {all: true; nothrow: true}): Promise<string[] | null>;
declare function which(command: string, options: which.Options & {all: true; nothrow?: false}): Promise<string[]>;
declare function which(command: string, options: which.Options & {all?: false; nothrow: true}): Promise<string | null>;
declare function which(command: string, options?: which.Options & {all?: false; nothrow?: false}): Promise<string>;
declare function which(command: string, options: which.Options): Promise<string | string[] | null>;
declare function which(command: string, callback: which.Callback): void;
declare function which(command: string, options: which.Options, callback: which.Callback): void;
declare namespace which {
  interface Options { path?: string; pathExt?: string; delimiter?: string; all?: boolean; nothrow?: boolean }
  type Callback = (error: Error | null, result?: string | string[] | null) => void;
  function sync(command: string, options: Options & {all: true; nothrow: true}): string[] | null;
  function sync(command: string, options: Options & {all: true; nothrow?: false}): string[];
  function sync(command: string, options: Options & {all?: false; nothrow: true}): string | null;
  function sync(command: string, options?: Options & {all?: false; nothrow?: false}): string;
  function sync(command: string, options: Options): string | string[] | null;
}
export = which;
