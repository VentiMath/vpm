export interface Node {
  readonly type: string;
}
export interface FileContext {
  get(key: string): unknown;
  set(key: string, value: number): unknown;
}
export interface Host {
  readonly types: object;
  assumption?(
    name:
      | "constantSuper"
      | "privateFieldsAsProperties"
      | "privateFieldsAsSymbols"
      | "setPublicClassFields"
      | "noDocumentAll",
  ): boolean | undefined;
}
export interface ParserOptions {
  plugins: unknown[];
}
export declare const FEATURES: Readonly<{
  fields: 2;
  privateMethods: 4;
  decorators: 8;
  privateIn: 16;
  staticBlocks: 32;
}>;
export type ClassFeature =
  | typeof FEATURES.fields
  | typeof FEATURES.privateMethods;
export interface ClassOptions {
  name: string;
  api: Host;
  feature: ClassFeature;
  loose?: boolean;
  manipulateOptions?(options: unknown, parser: ParserOptions): void;
}
export interface ClassPlugin {
  name: string;
  manipulateOptions?: ClassOptions["manipulateOptions"];
  pre(file: FileContext): void;
  visitor: {
    Class(
      path: { node: Node; scope: object },
      state: { file: FileContext },
    ): void;
  };
}
export declare function enableFeature(
  file: FileContext,
  feature: ClassFeature,
  loose?: boolean,
): void;
export declare function createClassFeaturePlugin(
  options: ClassOptions,
): ClassPlugin;
export interface CompilerPath {
  readonly node: Node;
  readonly scope: object;
  get: Function;
}
export declare function injectInitialization(
  path: CompilerPath,
  ctor: CompilerPath | null | undefined,
  nodes: readonly Node[],
  rename?: (visitor: object) => void,
  lastReturnsThis?: boolean,
): void;
export declare function buildCheckInRHS(
  rhs: Node,
  file: {
    availableHelper?(name: string): boolean;
    addHelper(name: string): Node;
  },
  knownObject?: boolean,
): Node;
