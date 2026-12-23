export declare class List<T> extends Array<T> {
  readonly first: T | null;
  readonly last: T | null;
  readonly isEmpty: boolean;
  toArray(): T[];
  appendData(node: T): this;
  prependData(node: T): this;
}
export interface CssNode {
  type: string;
  loc: null;
  name?: string | CssNode;
  children?: CssNode[] | null;
  value?: string | CssNode | null;
  property?: string;
  important?: boolean;
  unit?: string;
  selector?: CssNode | null;
  prelude?: CssNode | null;
  block?: CssNode | null;
}
export interface ParseOptions {
  context?:
    | "value"
    | "selectorList"
    | "selector"
    | "declaration"
    | "declarationList"
    | "block"
    | "stylesheet"
    | "rule";
  parseCustomProperty?: boolean;
  parseValue?: boolean;
  onParseError?: (error: SyntaxError, raw: CssNode) => void;
}
export interface Result {
  matched: { syntax: string; match: CssNode[] } | null;
  error: Error | null;
}
export interface Lexer {
  matchProperty(name: string, value: string | CssNode): Result;
  matchType(name: string, value: string | CssNode): Result;
}
export type Visitor = (
  node: CssNode,
  index: number | null,
  parent: CssNode[] | null,
) => unknown;
export declare const lexer: Lexer;
export declare function parse(input: string, options?: ParseOptions): CssNode;
export declare function generate(node: CssNode): string;
export declare function clone<T extends CssNode>(node: T): T;
export declare function toPlainObject(node: CssNode): CssNode;
export declare function fromPlainObject(node: CssNode): CssNode;
export declare function find(root: CssNode, test: Visitor): CssNode | null;
export declare function findAll(root: CssNode, test: Visitor): CssNode[];
export declare function walk(
  root: CssNode,
  options:
    | Visitor
    | { enter?: Visitor; leave?: Visitor; visit?: string; reverse?: boolean },
): void;
export declare namespace walk {
  const skip: unique symbol;
  const stop: unique symbol;
  export { skip, stop as break };
}
export interface ForkOptions {
  properties?: Record<string, string | null>;
  types?: Record<string, string | null>;
  atrules?: Record<string, unknown>;
}
export declare function fork(options?: ForkOptions): {
  List: typeof List;
  lexer: Lexer;
  fork: typeof fork;
  parse: typeof parse;
  generate: typeof generate;
  clone: typeof clone;
  toPlainObject: typeof toPlainObject;
  fromPlainObject: typeof fromPlainObject;
  find: typeof find;
  findAll: typeof findAll;
  walk: typeof walk;
};
