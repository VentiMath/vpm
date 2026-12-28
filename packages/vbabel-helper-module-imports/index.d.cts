export interface ImportPath {
  readonly node: { readonly type: string; readonly sourceType?: string } | null;
  readonly scope: object;
}
export interface ImportOptions {
  importedSource?: string;
  importedType?: "commonjs" | "es6";
  importedInterop?: "babel" | "compiled" | "uncompiled";
  importingInterop?: "babel" | "node";
  ensureLiveReference?: boolean;
  ensureNoContext?: boolean;
  nameHint?: string;
  blockHoist?: number;
  importPosition?: "before" | "after";
}
type Source = string | ImportOptions;
export type ImportReference =
  | { type: "Identifier"; name: string }
  | {
      type: "MemberExpression";
      object: object;
      property: object;
      computed: boolean;
    }
  | { type: "SequenceExpression"; expressions: object[] };
export declare class ImportInjector {
  constructor(path: ImportPath, source?: Source, options?: ImportOptions);
  addDefault(source?: Source, opts?: ImportOptions): ImportReference;
  addNamed(
    name: string,
    source?: Source,
    opts?: ImportOptions,
  ): ImportReference;
  addNamespace(source?: Source, opts?: ImportOptions): ImportReference;
  addSideEffect(source?: Source, opts?: ImportOptions): null;
}
export declare function addDefault(
  path: ImportPath,
  source: Source,
  options?: ImportOptions,
): ImportReference;
export declare function addNamed(
  path: ImportPath,
  name: string,
  source: Source,
  options?: ImportOptions,
): ImportReference;
export declare function addNamespace(
  path: ImportPath,
  source: Source,
  options?: ImportOptions,
): ImportReference;
export declare function addSideEffect(
  path: ImportPath,
  source: Source,
  options?: ImportOptions,
): null;
export declare function isModule(path: ImportPath): boolean;
