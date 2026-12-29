export interface BabelAPI {
  readonly version: string;
  assertVersion(range: string | number): void;
}
export interface FlowOptions {
  all?: boolean;
  enums?: boolean;
}
export interface FlowPlugin {
  name: "syntax-flow";
  manipulateOptions(options: unknown, parser: { plugins: unknown[] }): void;
}
export default function flow<API extends BabelAPI>(
  api: API,
  options?: FlowOptions | null,
  directory?: string,
): FlowPlugin;
