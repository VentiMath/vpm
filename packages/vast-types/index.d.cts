export interface SyntaxNode {
  type: string;
  [key: string]: unknown;
}
export interface Identifier extends SyntaxNode {
  type: "Identifier" | "JSXIdentifier";
  name: string;
}
export interface Checker<T> {
  check(value: unknown, deep?: boolean): value is T;
  assert(value: unknown, deep?: boolean): true;
  toString(): string;
}
export interface Builder<
  Args extends unknown[],
  Result extends SyntaxNode = SyntaxNode,
> {
  (...args: Args): Result;
  from(fields: Partial<Result>): Result;
}
type N = SyntaxNode;
export interface Builders {
  file: Builder<[N, string?]>;
  program: Builder<[N[]]>;
  blockStatement: Builder<[N[]]>;
  expressionStatement: Builder<[N]>;
  variableDeclarator: Builder<[N, (N | null)?]>;
  variableDeclaration: Builder<[string, N[]]>;
  returnStatement: Builder<[(N | null)?]>;
  ifStatement: Builder<[N, N, (N | null)?]>;
  identifier: Builder<[string], Identifier>;
  jsxIdentifier: Builder<[string], Identifier>;
  literal: Builder<[string | number | boolean | RegExp | null]>;
  stringLiteral: Builder<[string]>;
  numericLiteral: Builder<[number]>;
  booleanLiteral: Builder<[boolean]>;
  nullLiteral: Builder<[]>;
  binaryExpression: Builder<[string, N, N]>;
  logicalExpression: Builder<[string, N, N]>;
  assignmentExpression: Builder<[string, N, N]>;
  conditionalExpression: Builder<[N, N, N]>;
  unaryExpression: Builder<[string, N, boolean?]>;
  callExpression: Builder<[N, N[]]>;
  memberExpression: Builder<[N, N, boolean?]>;
  arrayExpression: Builder<[(N | null)[]]>;
  objectExpression: Builder<[N[]]>;
  objectPattern: Builder<[N[]]>;
  objectProperty: Builder<[N, N]>;
  property: Builder<[string, N, N]>;
  spreadElement: Builder<[N]>;
  importDeclaration: Builder<[N[], N, string?]>;
  importSpecifier: Builder<[N, (N | null)?]>;
  importDefaultSpecifier: Builder<[N]>;
  importNamespaceSpecifier: Builder<[N]>;
  jsxAttribute: Builder<[N, (N | null)?]>;
  jsxText: Builder<[string, string?]>;
  jsxMemberExpression: Builder<[N, N]>;
  jsxExpressionContainer: Builder<[N]>;
  jsxSpreadAttribute: Builder<[N]>;
  jsxOpeningElement: Builder<[N, N[]?, boolean?]>;
  jsxClosingElement: Builder<[N]>;
  jsxElement: Builder<[N, (N | null)?, N[]?]>;
  jsxEmptyExpression: Builder<[]>;
  jsxOpeningFragment: Builder<[]>;
  jsxClosingFragment: Builder<[]>;
  jsxFragment: Builder<[N, N, N[]?]>;
  line: Builder<[string, boolean?, boolean?]>;
  block: Builder<[string, boolean?, boolean?]>;
  commentLine: Builder<[string, boolean?, boolean?]>;
  commentBlock: Builder<[string, boolean?, boolean?]>;
  tsTypeAnnotation: Builder<[N]>;
  tsTypeReference: Builder<[N, (N | null)?]>;
  tsLiteralType: Builder<[N]>;
  tsPropertySignature: Builder<[N, (N | null)?, boolean?]>;
}
export const builders: Builders;
export const namedTypes: Record<string, Checker<N>> & {
  Identifier: Checker<Identifier>;
  JSXIdentifier: Checker<Identifier>;
};
export const builtInTypes: Record<string, Checker<unknown>>;
type Key = string | number;
export function getSupertypeNames(tag: string): string[];
export function getBuilderName(tag: string): string;
export function getFieldNames(value: object): string[];
export function getFieldValue(value: object, key: Key): unknown;
export function eachField(
  value: object,
  fn: (name: string, field: unknown) => void,
  scope?: unknown,
): void;
export function someField(
  value: object,
  fn: (name: string, field: unknown) => unknown,
  scope?: unknown,
): boolean;
export const astNodesAreEquivalent: {
  (a: unknown, b: unknown, path?: Key[]): boolean;
  assert(a: unknown, b: unknown): void;
};
export class Path<T = unknown> {
  constructor(value: T, parentPath?: Path | null, name?: Key | null);
  value: T;
  name: Key | null;
  parentPath: Path | null;
  get(...names: Key[]): Path;
  each(fn: (child: Path) => void, ctx?: unknown): void;
  map<U>(fn: (child: Path) => U, ctx?: unknown): U[];
  filter(fn: (child: Path) => unknown, ctx?: unknown): Path[];
  insertAt(index: number, ...values: unknown[]): this;
  insertBefore(...values: unknown[]): Path;
  insertAfter(...values: unknown[]): Path;
  push(...values: unknown[]): number;
  unshift(...values: unknown[]): number;
  pop(): unknown;
  shift(): unknown;
  replace(...values: unknown[]): Path[];
}
export interface Scope {
  readonly path: NodePath;
  readonly node: N;
  readonly depth: number;
  readonly parent: Scope | null;
  readonly isGlobal: boolean;
  declares(name: string): boolean;
  lookup(name: string): Scope | null;
  getBindings(): Record<string, NodePath[]>;
  getGlobalScope(): Scope;
  scan(force?: boolean): void;
}
export class NodePath<T = unknown> extends Path<T> {
  readonly node: N | null;
  readonly parent: NodePath | null;
  readonly scope: Scope | null;
  get(...names: Key[]): NodePath;
  prune(): NodePath | null;
}
export interface VisitorContext {
  currentPath: NodePath<N>;
  traverse(path: NodePath, methods?: Visitor): void;
  visit(path: NodePath, methods?: Visitor): unknown;
  reportChanged(): void;
  abort(): never;
}
export type Visitor = Record<
  `visit${string}`,
  (this: VisitorContext, path: NodePath<N>) => void | false | N
>;
export function visit<T>(
  root: NodePath<T> | T,
  methods: Visitor | PathVisitor,
): T;
export class PathVisitor {
  static fromMethodsObject(methods: Visitor | PathVisitor): PathVisitor;
  static visit: typeof visit;
  visit<T>(root: NodePath<T> | T): T;
  reportChanged(): void;
  wasChangeReported(): boolean;
}
