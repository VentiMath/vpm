/** Locations are source coordinates. Ranges are absolute offsets. */
export interface Position {
  line: number;
  column: number;
}
export interface SourceLocation {
  source?: string | null;
  start: Position;
  end: Position;
}
export interface BaseNodeWithoutComments {
  type: string;
  loc?: SourceLocation | null;
  range?: [number, number];
}
export interface Comment extends BaseNodeWithoutComments {
  type: "Line" | "Block";
  value: string;
}
export interface BaseNode extends BaseNodeWithoutComments {
  leadingComments?: Comment[];
  trailingComments?: Comment[];
}

// Plugins can accept any BaseNode. Binding walkers narrow the tags below.
type Tagged<Name extends string, Fields> = BaseNode & { type: Name } & Fields;
export type Identifier = Tagged<"Identifier", { name: string }>;
export type Literal = Tagged<
  "Literal",
  { value: string | number | boolean | null | bigint | RegExp; raw?: string }
>;
export type MemberExpression = Tagged<
  "MemberExpression",
  {
    object: Expression;
    property: Expression;
    computed: boolean;
    optional?: boolean;
  }
>;
export type CallExpression = Tagged<
  "CallExpression",
  {
    callee: Expression;
    arguments: (Expression | SpreadElement)[];
    optional?: boolean;
  }
>;
export type SpreadElement = Tagged<"SpreadElement", { argument: Expression }>;
export type Expression =
  | Identifier
  | Literal
  | MemberExpression
  | CallExpression
  | Tagged<"ThisExpression", {}>
  | Tagged<
      "ArrayExpression",
      { elements: (Expression | SpreadElement | null)[] }
    >
  | Tagged<"ObjectExpression", { properties: (Property | SpreadElement)[] }>;
export type RestElement = Tagged<"RestElement", { argument: Pattern }>;
export type AssignmentPattern = Tagged<
  "AssignmentPattern",
  { left: Pattern; right: Expression }
>;
export type ArrayPattern = Tagged<
  "ArrayPattern",
  { elements: (Pattern | null)[] }
>;
interface PropertyFields {
  key: Expression;
  computed: boolean;
  shorthand: boolean;
}
export type AssignmentProperty = Tagged<
  "Property",
  PropertyFields & { kind: "init"; method: false; value: Pattern }
>;
export type Property = Tagged<
  "Property",
  PropertyFields & {
    kind: "init" | "get" | "set";
    method: boolean;
    value: Expression | Pattern;
  }
>;
export type ObjectPattern = Tagged<
  "ObjectPattern",
  { properties: (AssignmentProperty | RestElement)[] }
>;
export type Pattern =
  | Identifier
  | ArrayPattern
  | ObjectPattern
  | AssignmentPattern
  | RestElement
  | MemberExpression;
export type VariableDeclarator = Tagged<
  "VariableDeclarator",
  { id: Pattern; init?: Expression | null }
>;
export type VariableDeclaration = Tagged<
  "VariableDeclaration",
  {
    kind: "const" | "let" | "var" | "using" | "await using";
    declarations: VariableDeclarator[];
  }
>;
export type ExpressionStatement = Tagged<
  "ExpressionStatement",
  { expression: Expression }
>;
export type Statement = VariableDeclaration | ExpressionStatement;
export type Program = Tagged<
  "Program",
  { sourceType: "script" | "module"; body: Statement[]; comments?: Comment[] }
>;
export type Node =
  | Program
  | Statement
  | VariableDeclarator
  | Expression
  | Pattern
  | Property
  | SpreadElement;
