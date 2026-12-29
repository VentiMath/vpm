declare function tailwindcss(
  options?: tailwindcss.PluginOptions,
): tailwindcss.Plugin[];
declare namespace tailwindcss {
  interface PluginOptions {
    optimize?: boolean | { minify?: boolean };
  }
  interface Plugin {
    name: string;
    enforce: "pre";
  }
}
export = tailwindcss;
