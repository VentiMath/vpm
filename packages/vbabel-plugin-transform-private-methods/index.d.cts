import type {
  Host,
  ClassPlugin,
  ParserOptions,
} from "vbabel-helper-create-class-features-plugin";
export interface TransformAPI extends Host {
  readonly version: string;
  assertVersion(range: number | string): void;
}
export interface Options {
  loose?: boolean;
}
export default function plugin<API extends TransformAPI>(
  api: API,
  options?: Options | null,
  directory?: string,
): ClassPlugin & {
  name: "transform-private-methods";
  manipulateOptions(options: unknown, parser: ParserOptions): void;
};
