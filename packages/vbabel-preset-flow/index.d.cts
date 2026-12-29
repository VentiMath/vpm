import strip from "vbabel-plugin-transform-flow-strip-types";
export interface Options {
  all?: boolean;
  allowDeclareFields?: boolean;
  ignoreExtensions?: boolean;
  experimental_useHermesParser?: boolean;
}
type Plugin = [typeof strip, Pick<Options, "all" | "allowDeclareFields">];
type Plugins = [Plugin] | ["babel-plugin-syntax-hermes-parser", Plugin];
export type Preset =
  | { plugins: Plugins }
  | { overrides: [{ plugins: Plugins; test(filename?: string): boolean }] };
export default function flow<
  API extends { version: string; assertVersion(value: string | number): void },
>(api: API, options?: Options | null, directory?: string): Preset;
