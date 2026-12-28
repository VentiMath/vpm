export interface BabelAPI {
  readonly version: string;
  assertVersion(range: string | number): void;
}
export interface TypeScriptOptions {
  isTSX?: boolean;
  dts?: boolean;
  disallowAmbiguousJSXLike?: boolean;
}
export interface TypeScriptPlugin {
  name: "syntax-typescript";
  manipulateOptions(options: unknown, parser: { plugins: unknown[] }): void;
}
export default function typescript<API extends BabelAPI>(
  api: API,
  options?: TypeScriptOptions | null,
  directory?: string,
): TypeScriptPlugin;
