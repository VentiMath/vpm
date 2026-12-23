import type { CssNode } from "vcss-tree";
export interface CheckResult {
  match: boolean;
  pseudoElement: string | null;
  ast: CssNode | null;
}
export interface Options {
  noexcept?: boolean;
  warn?: boolean;
  requireAst?: boolean;
}
export declare class DOMSelector<
  D extends { readonly documentElement: object | null },
  E = NonNullable<D["documentElement"]>,
> {
  constructor(
    window: { readonly document: D },
    document?: D,
    options?: {
      idlUtils?: { wrapperForImpl(value: unknown): unknown };
      domSymbolTree?: object;
    },
  );
  clear(): void;
  check(selector: string, element: E, options?: Options): CheckResult;
  matches(selector: string, element: E, options?: Options): boolean;
  closest(selector: string, element: E, options?: Options): E | null;
  querySelector(selector: string, root: object, options?: Options): E | null;
  querySelectorAll(selector: string, root: object, options?: Options): E[];
}
