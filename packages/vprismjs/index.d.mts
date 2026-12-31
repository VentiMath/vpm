// Both entry points share one set of grammar objects and one grammar type.
import {
  languages,
  Token,
  tokenize,
  highlight,
  highlightElement,
} from "./index.cjs";
export { languages, Token, tokenize, highlight, highlightElement };
export type { Grammar, TokenStream } from "./index.cjs";
declare const Prism: {
  languages: typeof languages;
  Token: typeof Token;
  highlight: typeof highlight;
  highlightElement: typeof highlightElement;
  tokenize: typeof tokenize;
};
export default Prism;
