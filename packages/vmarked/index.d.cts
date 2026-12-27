export declare function marked(src: string, options?: marked.Options): string;
export declare namespace marked {
  interface Token {
    type: string;
    text?: string;
    tokens?: Token[];
    depth?: number;
    lang?: string;
  }
  type TokensList = Token[] & {
    links: Record<string, { href: string; title?: string }>;
  };
  interface Options {
    gfm?: boolean;
    breaks?: boolean;
    pedantic?: false;
    smartypants?: false;
    sanitize?: false;
    async?: false;
    renderer?: Renderer;
    highlight?: (source: string, language: string) => string | null | undefined;
  }
  class Lexer {
    constructor(options?: Options);
    tokens: TokensList;
    inlineQueue: { src: string; tokens: Token[] }[];
    lex(source: string): TokensList;
    blockTokens(source: string, tokens?: Token[]): Token[];
    inlineTokens(source: string, tokens?: Token[]): Token[];
  }
  class Renderer {
    heading(
      html: string,
      level: number,
      raw: string,
      slug: (raw: string) => string,
    ): string;
  }
  function setOptions(options: Options): typeof marked;
  function parse(source: string, options?: Options): string;
}
export import Lexer = marked.Lexer;
export import Renderer = marked.Renderer;
export import parse = marked.parse;
export import setOptions = marked.setOptions;
