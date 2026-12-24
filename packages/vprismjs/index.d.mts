export interface Grammar {
  readonly name: string;
}
export class Token {
  constructor(type: string, content: string | TokenStream);
  type: string;
  content: string | TokenStream;
  alias: string | string[] | undefined;
}
export type TokenStream = (string | Token)[];
export const languages: Readonly<Record<string, Grammar>>;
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
declare const Prism: {
  languages: typeof languages;
  Token: typeof Token;
  highlight: typeof highlight;
  highlightElement: typeof highlightElement;
  tokenize: typeof tokenize;
};
export default Prism;
