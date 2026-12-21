declare function parser(
  transform?: (tree: parser.Root) => void,
  options?: parser.Options,
): parser.Processor;
declare namespace parser {
  interface Limits {
    maxNestingDepth?: number;
  }
  interface Options extends Limits {
    maxInputLength?: number;
    lossless?: true;
  }
  interface Processor {
    astSync(input: string, options?: Options): Root;
    processSync(input: string, options?: Options): string;
  }
  interface Base<Parent, Sibling> {
    readonly parent: Parent | undefined;
    readonly sourceIndex: number | undefined;
    spaces: { before: string; after: string };
    next(): Sibling | undefined;
    prev(): Sibling | undefined;
    remove(): this;
    toString(options?: Limits): string;
  }
  interface Children<T> {
    readonly nodes: readonly T[];
    readonly first: T | undefined;
    readonly last: T | undefined;
    readonly length: number;
    at(index: number): T | undefined;
    index(node: T | number): number;
    append(node: T): this;
    prepend(node: T): this;
    removeChild(child: number | T): this;
    removeAll(): this;
  }
  interface Root extends Base<never, never>, Children<Selector> {
    readonly type: "root";
    readonly value: undefined;
    trailingComma?: boolean;
  }
  interface Selector extends Base<Root | Pseudo, Selector>, Children<Node> {
    readonly type: "selector";
    readonly value: undefined;
  }
  interface Pseudo extends Base<Selector, Node>, Children<Selector> {
    readonly type: "pseudo";
    value: string;
  }
  interface Attribute extends Base<Selector, Node> {
    readonly type: "attribute";
    readonly attribute: string;
    readonly operator: string | undefined;
    readonly value: string | undefined;
    readonly insensitive: boolean | undefined;
    readonly quoteMark: "'" | '"' | null | undefined;
  }
  interface Token extends Base<Selector, Node> {
    readonly type:
      | "tag"
      | "class"
      | "id"
      | "universal"
      | "nesting"
      | "combinator"
      | "comment"
      | "string";
    readonly value: string;
  }
  type Node = Token | Attribute | Pseudo;
  function selector(options?: { nodes?: readonly Node[] }): Selector;
  function root(options?: { nodes?: readonly Selector[] }): Root;
  function pseudo(options: {
    value: string;
    nodes?: readonly Selector[];
  }): Pseudo;
}
export = parser;
