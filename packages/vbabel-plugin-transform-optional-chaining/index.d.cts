export interface TransformAPI {
  readonly version: string;
  readonly types: object;
  assertVersion(range: number | string): void;
  assumption?(name: "noDocumentAll"): boolean | undefined;
}
export interface TransformOptions {
  loose?: boolean;
}
export interface TransformPlugin {
  name: "transform-optional-chaining";
  manipulateOptions(options: unknown, parser: { plugins: unknown[] }): void;
  visitor: {
    "OptionalCallExpression|OptionalMemberExpression"(path: {
      readonly node: { type: string };
      readonly scope: object;
      replaceWith(value: never): unknown;
    }): void;
  };
}
export default function plugin<API extends TransformAPI>(
  api: API,
  options?: TransformOptions | null,
  directory?: string,
): TransformPlugin;
