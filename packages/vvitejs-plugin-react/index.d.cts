declare function react(options?: react.Options): react.Plugin[];
declare namespace react {
  type Filter = string | RegExp | (string | RegExp)[];
  interface Options {
    jsxImportSource?: string;
    jsxRuntime?: "classic" | "automatic";
    refreshInclude?: Filter;
    refreshExclude?: Filter;
    include?: Filter;
    exclude?: Filter;
  }
  /** Structural Vite plugin surface. Vite supplies the remaining hook types. */
  interface Plugin {
    name: string;
    enforce: "pre" | "post";
    apply?: "serve";
  }
  const preambleCode: string;
}
export = react;
