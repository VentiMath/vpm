export interface BabelAPI {
  readonly version: string;
  assertVersion(range: string | number): void;
}
export interface JSXPlugin {
  name: "syntax-jsx";
  manipulateOptions(options: unknown, parser: { plugins: unknown[] }): void;
}
export default function jsx<API extends BabelAPI>(
  api: API,
  options?: object | null,
  directory?: string,
): JSXPlugin;
