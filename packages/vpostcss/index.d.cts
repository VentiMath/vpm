declare function postcss(plugins: postcss.Plugin[]): postcss.Processor;
declare function postcss(...plugins: postcss.Plugin[]): postcss.Processor;
declare namespace postcss {
  interface Position {
    offset: number;
    line: number;
    column: number;
  }
  interface Source {
    input: Input;
    start: Position;
    end?: Position;
  }
  interface RawMap {
    version: number | string;
    sources: string[];
    sourcesContent?: (string | null)[];
    file?: string;
    names?: string[];
    mappings: string;
  }
  interface MapOutput {
    toJSON(): RawMap;
    toString(): string;
  }
  interface Options {
    from?: string;
    to?: string;
    map?:
      | boolean
      | {
          annotation?: string | boolean;
          inline?: boolean;
          sourcesContent?: boolean;
          prev?: string | RawMap | MapOutput;
        };
  }
  interface Diagnostic {
    index?: number;
    plugin?: string;
  }
  class CssSyntaxError extends Error {
    reason: string;
    line: number;
    column: number;
    file?: string;
    source?: string;
    plugin?: string;
  }
  class Input {
    constructor(css: string, options?: Options);
    css: string;
    from: string;
    file?: string;
    hasBOM: boolean;
    position(offset: number): Position;
  }
  interface Base {
    raws?: Record<string, unknown>;
    source?: Source;
  }
  class Node {
    constructor(props?: Base);
    type: string;
    raws: Record<string, unknown>;
    parent?: Container;
    source?: Source;
    root(): Node;
    prev(): Child | undefined;
    next(): Child | undefined;
    remove(): this;
    replaceWith(...nodes: Content[]): this;
    assign(props: Partial<this>): this;
    clone(props?: Partial<this>): this;
    cloneBefore(props?: Partial<this>): this;
    cloneAfter(props?: Partial<this>): this;
    error(reason: string, opts?: Diagnostic): CssSyntaxError;
    warn(result: Result, text: string, opts?: Diagnostic): Message;
    toString(): string;
  }
  type Child = AtRule | Rule | Declaration | Comment;
  type Content =
    | Child
    | Root
    | string
    | Child[]
    | DeclProps
    | RuleProps
    | AtProps
    | CommentProps;
  type Walker<T> = (item: T, index: number) => unknown;
  class Container extends Node {
    nodes?: Child[];
    readonly first: Child | undefined;
    readonly last: Child | undefined;
    each(fn: Walker<Child>): false | undefined;
    walk(fn: Walker<Child>): false | undefined;
    some(fn: Walker<Child>): boolean;
    every(fn: Walker<Child>): boolean;
    walkDecls(fn: Walker<Declaration>): false | undefined;
    walkDecls(
      match: string | RegExp,
      fn: Walker<Declaration>,
    ): false | undefined;
    walkRules(fn: Walker<Rule>): false | undefined;
    walkRules(match: string | RegExp, fn: Walker<Rule>): false | undefined;
    walkAtRules(fn: Walker<AtRule>): false | undefined;
    walkAtRules(match: string | RegExp, fn: Walker<AtRule>): false | undefined;
    walkComments(fn: Walker<Comment>): false | undefined;
    index(item: Child): number;
    append(...items: Content[]): this;
    prepend(...items: Content[]): this;
    insertBefore(item: number | Child, content: Content): this;
    insertAfter(item: number | Child, content: Content): this;
    removeChild(item: number | Child): this;
    removeAll(): this;
  }
  interface ContainerProps extends Base {
    nodes?: Child[];
  }
  interface RuleProps extends ContainerProps {
    selector: string;
  }
  interface AtProps extends ContainerProps {
    name: string;
    params?: string;
  }
  interface DeclProps extends Base {
    prop: string;
    value: string | number;
    important?: boolean;
  }
  interface CommentProps extends Base {
    text: string;
  }
  class Root extends Container {
    constructor(props?: ContainerProps);
    type: "root";
    nodes: Child[];
  }
  class Rule extends Container {
    constructor(props: RuleProps);
    type: "rule";
    nodes: Child[];
    selector: string;
  }
  class AtRule extends Container {
    constructor(props: AtProps);
    type: "atrule";
    name: string;
    params: string;
  }
  class Declaration extends Node {
    constructor(props: DeclProps);
    type: "decl";
    prop: string;
    value: string;
    important?: boolean;
  }
  class Comment extends Node {
    constructor(props: CommentProps);
    type: "comment";
    text: string;
  }
  function parse(css: string, opts?: Options): Root;
  function stringify(
    node: Node,
    emit: (text: string, node: Node) => void,
  ): void;
  function root(props?: ContainerProps): Root;
  function rule(props: RuleProps): Rule;
  function decl(props: DeclProps): Declaration;
  function atRule(props: AtProps): AtRule;
  function comment(props: CommentProps): Comment;
  interface Helpers {
    postcss: typeof postcss;
    result: Result;
    atRule: typeof atRule;
    root: typeof root;
    rule: typeof rule;
    decl: typeof decl;
    comment: typeof comment;
    parse: typeof parse;
  }
  type Handler<T> = (item: T, helpers: Helpers) => unknown;
  type Visitors<T> = Handler<T> | Record<string, Handler<T>>;
  interface Plugin {
    postcssPlugin: string;
    prepare?(result: Result): Partial<Plugin>;
    Once?: Handler<Root>;
    OnceExit?: Handler<Root>;
    Root?: Handler<Root>;
    RootExit?: Handler<Root>;
    AtRule?: Visitors<AtRule>;
    AtRuleExit?: Visitors<AtRule>;
    Rule?: Handler<Rule>;
    RuleExit?: Handler<Rule>;
    Declaration?: Visitors<Declaration>;
    DeclarationExit?: Visitors<Declaration>;
    Comment?: Handler<Comment>;
    CommentExit?: Handler<Comment>;
  }
  interface Message {
    type: string;
    text?: string;
    node?: Node;
    plugin?: string;
    line?: number;
    column?: number;
    endLine?: number;
    endColumn?: number;
    file?: string;
  }
  class Processor {
    constructor(plugins?: Plugin[]);
    version: string;
    plugins: Plugin[];
    use(plugin: Plugin): this;
    process(css: string | Root, opts?: Options): LazyResult;
  }
  class Result {
    constructor(processor: Processor, opts: Options);
    css: string;
    root: Root;
    processor: Processor;
    opts: Options;
    map?: MapOutput;
    messages: Message[];
    warnings(): Message[];
    warn(text: string, opts?: Diagnostic & { node?: Node }): Message;
    toString(): string;
  }
  class LazyResult implements PromiseLike<Result> {
    constructor(processor: Processor, css: string | Root, opts: Options);
    readonly processor: Processor;
    readonly opts: Options;
    readonly css: string;
    readonly root: Root;
    readonly map?: MapOutput;
    readonly messages: Message[];
    sync(): Result;
    async(): Promise<Result>;
    warnings(): Message[];
    then: Promise<Result>["then"];
    catch: Promise<Result>["catch"];
    finally: Promise<Result>["finally"];
    toString(): string;
  }
}
export = postcss;
