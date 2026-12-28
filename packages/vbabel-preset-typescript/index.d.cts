export interface PresetAPI {
  readonly version: string;
  assertVersion(range: string | number): void;
}
export interface Options {
  allExtensions?: boolean;
  isTSX?: boolean;
  ignoreExtensions?: boolean;
  disallowAmbiguousJSXLike?: boolean;
  allowDeclareFields?: boolean;
  allowNamespaces?: boolean;
  optimizeConstEnums?: boolean;
  onlyRemoveTypeImports?: boolean;
  jsxPragma?: string;
  jsxPragmaFrag?: string;
  rewriteImportExtensions?: boolean;
}
export interface Override {
  test?: RegExp;
  sourceType?: "module" | "unambiguous";
  plugins: [Function, Record<string, unknown>][];
}
export interface Preset {
  plugins: Function[];
  overrides: Override[];
}
export default function preset<API extends PresetAPI>(
  api: API,
  options?: Options | null,
  directory?: string,
): Preset;
