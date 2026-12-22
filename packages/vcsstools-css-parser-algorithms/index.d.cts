import type {
  CSSToken,
  TokenFunction,
  ParseError,
} from "vcsstools-css-tokenizer";
export enum ComponentValueType {
  Function = "function",
  SimpleBlock = "simple-block",
  Token = "token",
  Whitespace = "whitespace",
  Comment = "comment",
}
export type ContainerNode = FunctionNode | SimpleBlockNode;
export type ComponentValue =
  | ContainerNode
  | TokenNode
  | WhitespaceNode
  | CommentNode;
type Group = { value: ComponentValue[] };
type Visitor<S, P = Group> = (
  entry: { node: ComponentValue; parent: P; state?: S },
  index: number | string,
) => boolean | void;
type Options = { onParseError?: (error: ParseError) => void };
interface TokenSource {
  tokens(): CSSToken[];
}
export abstract class ContainerNodeBaseClass {
  value: ComponentValue[];
  constructor(children?: ComponentValue[]);
  at(index: number | string): ComponentValue | undefined;
  indexOf(child: ComponentValue): number | string;
  tokens(): CSSToken[];
  toString(): string;
  toJSON(): Record<string, unknown>;
  forEach<S>(visit: Visitor<S, ContainerNode>, state?: S): false | undefined;
  walk<S>(visit: Visitor<S, ContainerNode>, state?: S): false | undefined;
}
export class FunctionNode extends ContainerNodeBaseClass {
  type: ComponentValueType.Function;
  constructor(
    name: TokenFunction,
    endToken: CSSToken,
    children: ComponentValue[],
  );
  name: TokenFunction;
  endToken: CSSToken;
  normalize(): void;
  getName(): string;
  isFunctionNode(): this is FunctionNode;
  static isFunctionNode(value: unknown): value is FunctionNode;
}
export function isFunctionNode(value: unknown): value is FunctionNode;
export class SimpleBlockNode extends ContainerNodeBaseClass {
  type: ComponentValueType.SimpleBlock;
  constructor(
    startToken: CSSToken,
    endToken: CSSToken,
    children: ComponentValue[],
  );
  startToken: CSSToken;
  endToken: CSSToken;
  normalize(): void;

  isSimpleBlockNode(): this is SimpleBlockNode;
  static isSimpleBlockNode(value: unknown): value is SimpleBlockNode;
}
export function isSimpleBlockNode(value: unknown): value is SimpleBlockNode;
export class TokenNode {
  type: ComponentValueType.Token;
  constructor(value: CSSToken);
  value: CSSToken;
  tokens(): [CSSToken];
  toString(): string;
  toJSON(): Record<string, unknown>;
  isTokenNode(): this is TokenNode;
  static isTokenNode(value: unknown): value is TokenNode;
}
export function isTokenNode(value: unknown): value is TokenNode;
export class WhitespaceNode {
  type: ComponentValueType.Whitespace;
  constructor(value: CSSToken[]);
  value: CSSToken[];
  tokens(): CSSToken[];
  toString(): string;
  toJSON(): Record<string, unknown>;
  isWhitespaceNode(): this is WhitespaceNode;
  static isWhitespaceNode(value: unknown): value is WhitespaceNode;
}
export function isWhitespaceNode(value: unknown): value is WhitespaceNode;
export class CommentNode {
  type: ComponentValueType.Comment;
  constructor(value: CSSToken);
  value: CSSToken;
  tokens(): CSSToken[];
  toString(): string;
  toJSON(): Record<string, unknown>;
  isCommentNode(): this is CommentNode;
  static isCommentNode(value: unknown): value is CommentNode;
}
export function isCommentNode(value: unknown): value is CommentNode;
export function isWhiteSpaceOrCommentNode(
  node: unknown,
): node is CommentNode | WhitespaceNode;
export function parseComponentValue(
  input: CSSToken[],
  options?: Options,
): ComponentValue | undefined;
export function parseListOfComponentValues(
  input: CSSToken[],
  options?: Options,
): ComponentValue[];
export function parseCommaSeparatedListOfComponentValues(
  input: CSSToken[],
  options?: Options,
): ComponentValue[][];
export function forEach<S>(
  nodes: ComponentValue[],
  visitor: Visitor<S>,
  state?: S,
): false | undefined;
export function walk<S>(
  nodes: ComponentValue[],
  visitor: Visitor<S>,
  state?: S,
): false | undefined;
export function walkerIndexGenerator<T>(
  input: T[],
): (list: T[], item: T, index: number) => number;
export function replaceComponentValues(
  groups: ComponentValue[][],
  fn: (item: ComponentValue) => ComponentValue | ComponentValue[] | void,
): ComponentValue[][];
export function gatherNodeAncestry(
  node: ContainerNode,
): Map<ComponentValue, ContainerNode>;
export function stringify(groups: ComponentValue[][]): string;
export function sourceIndices(
  node: TokenSource | TokenSource[],
): [number, number];
