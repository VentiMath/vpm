import type { types, Parser, PrintOptions } from "vrecast";
declare namespace query {
  type Grammar = "babel" | "tsx" | "ts" | Parser;
  type Node = types.SyntaxNode;
  type Path = types.NodePath<Node> & { readonly node: Node };
  type Replacement = Node | ((path: Path, index: number) => Node);
  type Predicate = (path: Path, index: number) => boolean;
  interface Collection {
    readonly length: number;
    size(): number;
    paths(): Path[];
    nodes(): Node[];
    get(): Path | undefined;
    get(...keys: (string | number)[]): types.NodePath | undefined;
    at(index: number): Collection;
    forEach(fn: (path: Path, index: number) => void): this;
    filter(fn: Predicate): Collection;
    find(
      kind: types.Checker<Node>,
      filter?: object | ((value: Node) => boolean),
    ): Collection;
    replaceWith(next: Replacement | Node[]): this;
    insertBefore(next: Replacement): this;
    insertAfter(next: Replacement): this;
    remove(): this;
    toSource(options?: PrintOptions): string | string[];
  }
  type Query = types.Builders &
    typeof types.namedTypes & {
      (
        input: string | Node | Path | Collection | (Node | Path)[],
        options?: { parser?: Grammar },
      ): Collection;
      types: typeof types;
      withParser(parser: Grammar): Query;
      match(value: unknown, filter: unknown): boolean;
    };
}
declare const query: query.Query;
export = query;
