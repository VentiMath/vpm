// Only objects from this registry are accepted by tokenize and highlight.
declare const registered: unique symbol;
type Language =
  | "javascript"
  | "typescript"
  | "jsx"
  | "tsx"
  | "markup"
  | "css"
  | "json"
  | "bash"
  | "diff"
  | "plain";
type Alias =
  | "js"
  | "ts"
  | "html"
  | "xml"
  | "svg"
  | "webmanifest"
  | "sh"
  | "shell"
  | "text"
  | "plaintext"
  | "txt";
export interface Grammar {
  readonly [registered]: true;
  readonly name: Language;
}
export class Token {
  constructor(type: string, content: string | TokenStream);
  type: string;
  content: string | TokenStream;
  alias: string | string[] | undefined;
}
export type TokenStream = (string | Token)[];
export const languages: Readonly<
  Record<Language | Alias, Grammar> & Record<string, Grammar | undefined>
>;
export function tokenize(source: string, grammar: Grammar): TokenStream;
export function highlight(
  source: string,
  grammar: Grammar,
  language: string,
): string;
export function highlightElement(
  element: Element,
  async?: boolean,
  callback?: (this: Element) => void,
): void;
