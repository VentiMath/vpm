export { isModule } from "vbabel-helper-module-imports";
export interface AST {
  readonly type: string;
}
export interface ProgramPath {
  readonly node: AST;
  readonly scope: object;
}
export interface HelperPath {
  readonly hub: { addHelper(name: string): AST };
}
export type Interop = "babel" | "node" | "none";
export type LoadMode =
  | "none"
  | "default"
  | "namespace"
  | "node-default"
  | "node-namespace";
export interface SourceMetadata {
  name: string;
  interop: LoadMode;
  loc: unknown;
  imports: Map<string, string>;
  importsNamespace: Set<string>;
  reexports: Map<string, string>;
  reexportNamespace: Set<string>;
  reexportAll: { loc: unknown } | null;
  referenced: boolean;
  lazy: boolean;
  wrap: unknown;
}
export interface ModuleMetadata {
  exportName: string;
  exportNameListName: string | null;
  hasExports: boolean;
  local: Map<string, { names: string[]; kind: "block" | "hoisted" | "var" }>;
  source: Map<string, SourceMetadata>;
  stringSpecifiers: Set<string>;
}
export type WrapReference = (
  reference: AST,
  payload: unknown,
) => AST | undefined | null;
export interface ModuleOptions {
  exportName?: string;
  allowTopLevelThis?: boolean;
  strictMode?: boolean;
  strict?: boolean;
  noInterop?: boolean;
  loose?: boolean;
  enumerableModuleMeta?: boolean;
  constantReexports?: boolean;
  esNamespaceOnly?: boolean;
  filename?: string;
  importInterop?: Interop | ((source: string, filename?: string) => Interop);
  wrapReference?: WrapReference;
  getWrapperPayload?(
    source: string,
    metadata: SourceMetadata,
    statements: AST[],
  ): unknown;
}
export interface ModuleNameOptions {
  moduleId?: string;
  moduleIds?: boolean;
  getModuleId?(name: string): string | undefined;
  moduleRoot?: string;
}
export declare function rewriteModuleStatementsAndPrepareHeader(
  path: ProgramPath,
  options?: ModuleOptions,
): { meta: ModuleMetadata; headers: AST[] };
export declare function buildNamespaceInitStatements(
  meta: ModuleMetadata,
  info: SourceMetadata,
  constantReexports?: boolean,
  wrapReference?: WrapReference,
): AST[];
export declare function hasExports(meta: ModuleMetadata): boolean;
export declare function isSideEffectImport(meta: SourceMetadata): boolean;
export declare function wrapInterop<T extends AST>(
  path: HelperPath,
  load: T,
  mode: LoadMode,
): AST | null;
export declare function rewriteThis(program: ProgramPath): void;
export declare function getModuleName(
  file: ModuleNameOptions & {
    filename?: string;
    filenameRelative?: string;
    sourceRoot?: string;
  },
  options?: ModuleNameOptions,
): string | null;
export declare function ensureStatementsHoisted(
  statements: readonly AST[],
): void;
export declare function getDynamicImportSource<T extends AST>(node: T): AST;
export declare function buildDynamicImport<T extends AST>(
  node: T,
  defer: boolean,
  wrapToPromise: boolean,
  build: (source: AST) => AST,
): AST;
