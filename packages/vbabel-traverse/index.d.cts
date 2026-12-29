import type { Node } from "vbabel-types";
export type { Node };
export type Visit<S> = (this: S, path: NodePath, state: S) => void;
export type Visitor<S = unknown> = {
  [type: string]: Visit<S> | { enter?: Visit<S>; exit?: Visit<S> } | undefined;
};
export interface Binding {
  identifier: Node;
  path: NodePath;
  scope: Scope;
  kind: string;
  constant: boolean;
  readonly referenced: boolean;
  readonly references: number;
  referencePaths: NodePath[];
  constantViolations: NodePath[];
}
export class Scope {
  constructor(path: NodePath);
  readonly parent: Scope | undefined;
  readonly path: NodePath;
  readonly block: Node;
  bindings: Record<string, Binding>;
  globals: Record<string, Node>;
  init(): void;
  crawl(): void;
  getBinding(name: string): Binding | undefined;
  getOwnBinding(name: string): Binding | undefined;
  hasBinding(
    name: string,
    options?: boolean | { noGlobals?: boolean; noUids?: boolean },
  ): boolean;
  hasOwnBinding(name: string): boolean;
  getAllBindings(): Record<string, Binding>;
  getBindingIdentifier(name: string): Node | undefined;
  getProgramParent(): Scope;
  getFunctionParent(): Scope | null;
  generateUid(hint?: string): string;
  generateUidIdentifier(hint?: string): Node;
  generateUidIdentifierBasedOnNode(node: Node, fallback?: string): Node;
  generateDeclaredUidIdentifier(name?: string): Node;
  registerDeclaration(path: NodePath): void;
  removeBinding(name: string): void;
  push(options: {
    id: Node;
    init?: Node | null;
    kind?: string;
    unique?: boolean;
    _blockHoist?: number;
  }): void;
  rename(name: string, to?: string): void;
}
export class Hub {
  getCode(): string | undefined;
  buildError(node: Node, message: string, kind?: ErrorConstructor): Error;
  addHelper(name: string): Node;
}
export class NodePath<N extends Node = Node> {
  static get(options: {
    parent: Node;
    key: string | number;
    parentPath?: NodePath;
    hub?: Hub;
    container?: Node | Node[];
    listKey?: string;
  }): NodePath;
  node: N;
  type: string;
  parent: Node;
  parentPath: NodePath | null;
  scope: Scope;
  key: string | number;
  listKey?: string;
  hub?: Hub;
  inList: boolean;
  removed: boolean;
  [predicate: `is${string}`]: (opts?: object) => boolean;
  setContext(): this;
  get(
    name:
      | "params"
      | "arguments"
      | "declarations"
      | "specifiers"
      | "attributes"
      | "elements",
  ): NodePath[];
  get(
    name: "body",
  ): N extends { type: "Program" | "BlockStatement" }
    ? NodePath[]
    : NodePath | NodePath[];
  get(name: string): NodePath;
  getSibling(key: number): NodePath;
  getAncestry(): NodePath[];
  getFunctionParent(): NodePath | null;
  getStatementParent(): NodePath;
  findParent(test: (path: NodePath) => boolean): NodePath | null;
  getSource(): string;
  getData(key: string): unknown;
  setData(key: string, value: unknown): unknown;
  traverse<S = unknown>(visitor: Visitor<S>, state?: S): void;
  skip(): void;
  stop(): void;
  skipKey(name: string): void;
  requeue(path?: NodePath): void;
  ensureBlock(): Node;
  remove(): void;
  replaceWith(next: Node): NodePath[];
  replaceWithMultiple(next: Node[]): NodePath[];
  insertBefore(nodes: Node | Node[]): NodePath[];
  insertAfter(nodes: Node | Node[]): NodePath[];
  pushContainer(key: string, nodes: Node | Node[]): NodePath[];
  unshiftContainer(key: string, nodes: Node | Node[]): NodePath[];
  buildCodeFrameError(message: string, kind?: ErrorConstructor): Error;
}
export const visitors: {
  explode<S>(visitor: Visitor<S>): Visitor<S>;
  verify<S>(visitor: Visitor<S>): void;
  merge<S>(visitors: Visitor<S>[], states?: S[]): Visitor<S>;
  environmentVisitor<S>(visitor: Visitor<S>): Visitor<S>;
  isExplodedVisitor(visitor: unknown): boolean;
};
declare function traverse<S = unknown>(
  node: Node,
  visitor?: Visitor<S> | { noScope: true; [key: string]: boolean | Visit<S> },
  scope?: Scope,
  state?: S,
  parentPath?: NodePath,
  visitSelf?: boolean,
): void;
declare namespace traverse {
  const visitors: typeof import("./index.cjs").visitors;
  const explode: typeof visitors.explode;
  const verify: typeof visitors.verify;
  function cheap(node: Node, enter: (node: Node) => void): void;
  function hasType(node: Node, type: string, denylist?: string[]): boolean;
  function removeProperties<N extends Node>(
    node: N,
    opts?: { preserveComments?: boolean },
  ): N;
}
export default traverse;
export type Traverse = typeof traverse;
