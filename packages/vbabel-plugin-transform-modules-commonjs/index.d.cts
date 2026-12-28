import type {
  AST,
  SourceMetadata,
  Interop,
} from "vbabel-helper-module-transforms";
export interface TransformAPI {
  readonly version: string;
  readonly types: object;
  assertVersion(range: number | string): void;
  assumption?(
    name: "constantReexports" | "enumerableModuleMeta",
  ): boolean | undefined;
}
export interface CommonJSOptions {
  strict?: boolean;
  strictMode?: boolean;
  noInterop?: boolean;
  importInterop?: Interop | ((source: string, filename?: string) => Interop);
  allowTopLevelThis?: boolean;
  allowCommonJSExports?: boolean;
  loose?: boolean;
  lazy?: boolean | readonly string[] | ((source: string) => boolean);
  strictNamespace?: boolean;
  mjsStrictNamespace?: boolean;
}
export interface CommonJSHook<Payload> {
  name: string;
  getWrapperPayload?(
    source: string,
    info: SourceMetadata,
    declarations: AST[],
  ): Payload | null | undefined;
  wrapReference?(ref: AST, payload: Payload): AST | null | undefined;
  buildRequireWrapper?(
    name: string,
    init: AST,
    payload: Payload,
    referenced: boolean,
  ): AST | false | null | undefined;
}
export declare function defineCommonJSHook<Payload>(
  file: object,
  hook: CommonJSHook<Payload>,
): void;
export interface VisitorState {
  readonly file: object;
}
export interface VisitorPath {
  readonly node: AST;
  readonly scope: object;
}
export interface TransformPlugin {
  name: "transform-modules-commonjs";
  pre(file: { set(key: string, value: string): unknown }): void;
  visitor: {
    Program: { exit(path: VisitorPath, state: VisitorState): void };
    CallExpression(path: VisitorPath, state: VisitorState): void;
    ImportExpression(path: VisitorPath, state: VisitorState): void;
  };
}
export default function plugin<API extends TransformAPI>(
  api: API,
  options?: CommonJSOptions | null,
  directory?: string,
): TransformPlugin;
