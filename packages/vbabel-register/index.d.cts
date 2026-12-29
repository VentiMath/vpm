declare function register(options?: register.Options): void;
declare namespace register {
  type Match =
    | string
    | RegExp
    | ((
        filename: string | undefined,
        context: {
          dirname: string;
          envName: string;
          caller?: { name: string };
        },
      ) => boolean);
  interface Options {
    cwd?: string;
    cache?: boolean;
    extensions?: readonly string[] | string;
    plugins?: readonly unknown[];
    presets?: readonly unknown[];
    ignore?: readonly Match[];
    only?: readonly Match[];
    caller?: { name?: string; [key: string]: unknown };
    sourceMaps?: boolean | "inline" | "both";
    configFile?: boolean | string;
    babelrc?: boolean;
    [babelOption: string]: unknown;
  }
  function revert(): void;
}
export = register;
