import type { Node, Program, File } from "vbabel-types";
export interface Parser {
  parse(input: string, options: object): File | { program: Program };
}
export interface Options {
  placeholderPattern?: RegExp | false;
  placeholderWhitelist?: Set<string>;
  syntacticPlaceholders?: boolean;
  preserveComments?: boolean;
  plugins?: Array<string | [string, object]>;
  sourceType?: "module" | "script" | "unambiguous";
  [parserOption: string]: unknown;
}
export type Replacement = Node | string | Node[] | null;
export type Values = Record<string, Replacement> | Replacement[];
export type Build<R> = (values?: Values) => R;
export interface Format<R> {
  (source: string, options?: Options): Build<R>;
  (source: TemplateStringsArray, ...values: Replacement[]): Build<R>;
  (options: Options): Format<R>;
  ast(source: string, options?: Options): R;
  ast(source: TemplateStringsArray, ...values: Replacement[]): R;
}
export interface Template extends Format<Node | Node[] | undefined> {
  statement: Format<Node>;
  statements: Format<Node[]>;
  expression: Format<Node>;
  program: Format<Program>;
  smart: Format<Node | Node[] | undefined>;
}
export function createTemplate(parser: Parser): Template;
export const statement: Template["statement"],
  statements: Template["statements"],
  expression: Template["expression"],
  program: Template["program"],
  smart: Template["smart"];
declare const template: Template;
export default template;
