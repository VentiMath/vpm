import {
  tokenize,
  isTokenIdent,
  type TokenIdent,
  type ParseError,
} from "vcsstools-css-tokenizer";
const idents: TokenIdent[] = tokenize(
  { css: "--chart" },
  {
    onParseError(error: ParseError) {
      void error.sourceEnd;
    },
  },
).filter(isTokenIdent);
