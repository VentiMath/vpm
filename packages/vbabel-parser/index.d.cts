export type ParserPlugin = "typescript" | "jsx";
export interface ParserOptions {
  sourceType?: "module" | "script" | "unambiguous";
  sourceFilename?: string;
  plugins?: readonly ParserPlugin[];
  ranges?: boolean;
  createImportExpressions?: boolean;
  createParenthesizedExpressions?: boolean;
}
export interface Position {
  line: number;
  column: number;
  index: number;
}
export interface Node {
  type: string;
  start: number;
  end: number;
  range?: [number, number];
  loc: {
    start: Position;
    end: Position;
    filename?: string;
    identifierName?: string;
  };
  [field: string]: unknown;
}
export interface Program extends Node {
  type: "Program";
  sourceType: "module" | "script";
  body: Node[];
}
export interface File extends Node {
  type: "File";
  program: Program;
  comments: Node[];
  errors: SyntaxError[];
}
export function parse(source: string, options?: ParserOptions): File;
export function parseExpression(source: string, options?: ParserOptions): Node;

export const tokTypes: Readonly<
  Record<
    string,
    { readonly label: string; readonly keyword?: string } | undefined
  >
>;
