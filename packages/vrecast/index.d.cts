import * as types from "vast-types";
export { types };
export const visit: typeof types.visit;
export interface Program extends types.SyntaxNode {
  type: "Program";
  body: types.SyntaxNode[];
}
export interface File extends types.SyntaxNode {
  type: "File";
  program: Program;
}
export interface Parser {
  parse(
    source: string,
    options: {
      sourceType: "script" | "module" | "unambiguous";
      tokens: boolean;
      loc: boolean;
      range: boolean;
    },
  ): object;
}
export interface ParseOptions {
  parser: Parser;
  sourceType?: "module" | "script" | "unambiguous";
  tokens?: boolean;
}
export interface PrintOptions {
  quote?: "single" | "double" | "auto";
}
export interface PrintResult {
  code: string;
  toString(): string;
}
export function parse(source: string, options: ParseOptions): File;
export function print(
  tree: types.SyntaxNode | types.NodePath,
  options?: PrintOptions,
): PrintResult;
