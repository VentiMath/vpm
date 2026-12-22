export enum TokenType {
  AtKeyword = "at-keyword-token",
  BadString = "bad-string-token",
  BadURL = "bad-url-token",
  CDC = "CDC-token",
  CDO = "CDO-token",
  Colon = "colon-token",
  Comma = "comma-token",
  Delim = "delim-token",
  Dimension = "dimension-token",
  EOF = "EOF-token",
  Function = "function-token",
  Hash = "hash-token",
  Ident = "ident-token",
  Number = "number-token",
  Percentage = "percentage-token",
  Semicolon = "semicolon-token",
  String = "string-token",
  URL = "url-token",
  Whitespace = "whitespace-token",
  UnicodeRange = "unicode-range-token",
  Comment = "comment",
  OpenParen = "(-token",
  CloseParen = ")-token",
  OpenCurly = "{-token",
  CloseCurly = "}-token",
  OpenSquare = "[-token",
  CloseSquare = "]-token",
}
export enum HashType {
  ID = "id",
  Unrestricted = "unrestricted",
}
export enum NumberType {
  Integer = "integer",
  Number = "number",
}
export type Token<T extends TokenType, V> = [
  kind: T,
  text: string,
  start: number,
  end: number,
  details: V,
];
export type TokenAtKeyword = Token<
  typeof TokenType.AtKeyword,
  { value: string }
>;
export type TokenBadString = Token<typeof TokenType.BadString, undefined>;
export type TokenBadURL = Token<typeof TokenType.BadURL, undefined>;
export type TokenCDC = Token<typeof TokenType.CDC, undefined>;
export type TokenCDO = Token<typeof TokenType.CDO, undefined>;
export type TokenColon = Token<typeof TokenType.Colon, undefined>;
export type TokenComma = Token<typeof TokenType.Comma, undefined>;
export type TokenDelim = Token<typeof TokenType.Delim, { value: string }>;
export type TokenDimension = Token<
  typeof TokenType.Dimension,
  {
    value: number;
    signCharacter: "+" | "-" | undefined;
    unit: string;
    type: NumberType;
  }
>;
export type TokenEOF = Token<typeof TokenType.EOF, undefined>;
export type TokenFunction = Token<typeof TokenType.Function, { value: string }>;
export type TokenHash = Token<
  typeof TokenType.Hash,
  { value: string; type: HashType }
>;
export type TokenIdent = Token<typeof TokenType.Ident, { value: string }>;
export type TokenNumber = Token<
  typeof TokenType.Number,
  { value: number; signCharacter: "+" | "-" | undefined; type: NumberType }
>;
export type TokenPercentage = Token<
  typeof TokenType.Percentage,
  { value: number; signCharacter: "+" | "-" | undefined }
>;
export type TokenSemicolon = Token<typeof TokenType.Semicolon, undefined>;
export type TokenString = Token<typeof TokenType.String, { value: string }>;
export type TokenURL = Token<typeof TokenType.URL, { value: string }>;
export type TokenWhitespace = Token<typeof TokenType.Whitespace, undefined>;
export type TokenUnicodeRange = Token<
  typeof TokenType.UnicodeRange,
  { startOfRange: number; endOfRange: number }
>;
export type TokenComment = Token<typeof TokenType.Comment, undefined>;
export type TokenOpenParen = Token<typeof TokenType.OpenParen, undefined>;
export type TokenCloseParen = Token<typeof TokenType.CloseParen, undefined>;
export type TokenOpenCurly = Token<typeof TokenType.OpenCurly, undefined>;
export type TokenCloseCurly = Token<typeof TokenType.CloseCurly, undefined>;
export type TokenOpenSquare = Token<typeof TokenType.OpenSquare, undefined>;
export type TokenCloseSquare = Token<typeof TokenType.CloseSquare, undefined>;
export type CSSToken =
  | TokenAtKeyword
  | TokenBadString
  | TokenBadURL
  | TokenCDC
  | TokenCDO
  | TokenColon
  | TokenComma
  | TokenDelim
  | TokenDimension
  | TokenEOF
  | TokenFunction
  | TokenHash
  | TokenIdent
  | TokenNumber
  | TokenPercentage
  | TokenSemicolon
  | TokenString
  | TokenURL
  | TokenWhitespace
  | TokenUnicodeRange
  | TokenComment
  | TokenOpenParen
  | TokenCloseParen
  | TokenOpenCurly
  | TokenCloseCurly
  | TokenOpenSquare
  | TokenCloseSquare;
export type NumericToken = TokenDimension | TokenNumber | TokenPercentage;
export class ParseError extends Error {
  sourceStart: number;
  sourceEnd: number;
  parserState: string[];
  constructor(message: string, start: number, end: number, steps: string[]);
}
export class ParseErrorWithToken extends ParseError {
  token: CSSToken;
  constructor(
    message: string,
    start: number,
    end: number,
    steps: string[],
    token: CSSToken,
  );
}
export const ParseErrorMessage: Readonly<Record<string, string>>;
type Input = { css: { valueOf(): string }; unicodeRangesAllowed?: boolean };
type Options = { onParseError?: (error: ParseError) => void };
export function tokenize(input: Input, options?: Options): CSSToken[];
export function tokenizer(
  input: Input,
  options?: Options,
): { nextToken(): CSSToken; endOfFile(): boolean };
export function stringify(...items: CSSToken[] | CSSToken[][]): string;
export function cloneTokens(items: CSSToken[]): CSSToken[];
export function mutateUnit(token: TokenDimension, name: string): void;
export function mutateIdent(token: TokenIdent, name: string): void;
export function mirrorVariantType(kind: TokenType): TokenType | null;
export function mirrorVariant(token: CSSToken): CSSToken | null;
export function isToken(x: unknown): x is CSSToken;
export function isTokenNumeric(x?: CSSToken | null): x is NumericToken;
export function isTokenWhiteSpaceOrComment(
  x?: CSSToken | null,
): x is TokenComment | TokenWhitespace;
export function isTokenAtKeyword(x?: CSSToken | null): x is TokenAtKeyword;
export function isTokenBadString(x?: CSSToken | null): x is TokenBadString;
export function isTokenBadURL(x?: CSSToken | null): x is TokenBadURL;
export function isTokenCDC(x?: CSSToken | null): x is TokenCDC;
export function isTokenCDO(x?: CSSToken | null): x is TokenCDO;
export function isTokenColon(x?: CSSToken | null): x is TokenColon;
export function isTokenComma(x?: CSSToken | null): x is TokenComma;
export function isTokenDelim(x?: CSSToken | null): x is TokenDelim;
export function isTokenDimension(x?: CSSToken | null): x is TokenDimension;
export function isTokenEOF(x?: CSSToken | null): x is TokenEOF;
export function isTokenFunction(x?: CSSToken | null): x is TokenFunction;
export function isTokenHash(x?: CSSToken | null): x is TokenHash;
export function isTokenIdent(x?: CSSToken | null): x is TokenIdent;
export function isTokenNumber(x?: CSSToken | null): x is TokenNumber;
export function isTokenPercentage(x?: CSSToken | null): x is TokenPercentage;
export function isTokenSemicolon(x?: CSSToken | null): x is TokenSemicolon;
export function isTokenString(x?: CSSToken | null): x is TokenString;
export function isTokenURL(x?: CSSToken | null): x is TokenURL;
export function isTokenWhitespace(x?: CSSToken | null): x is TokenWhitespace;
export function isTokenUnicodeRange(
  x?: CSSToken | null,
): x is TokenUnicodeRange;
export function isTokenComment(x?: CSSToken | null): x is TokenComment;
export function isTokenOpenParen(x?: CSSToken | null): x is TokenOpenParen;
export function isTokenCloseParen(x?: CSSToken | null): x is TokenCloseParen;
export function isTokenOpenCurly(x?: CSSToken | null): x is TokenOpenCurly;
export function isTokenCloseCurly(x?: CSSToken | null): x is TokenCloseCurly;
export function isTokenOpenSquare(x?: CSSToken | null): x is TokenOpenSquare;
export function isTokenCloseSquare(x?: CSSToken | null): x is TokenCloseSquare;
