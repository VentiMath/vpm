import type { ComponentValue } from "vcsstools-css-parser-algorithms";
import type {
  TokenDimension,
  TokenNumber,
  TokenPercentage,
} from "vcsstools-css-tokenizer";
export type GlobalsWithStrings = Map<
  string,
  string | TokenNumber | TokenPercentage | TokenDimension
>;
export interface conversionOptions {
  toCanonicalUnits?: boolean;
  precision?: number;
  rawPercentages?: boolean;
  calcWrapper?: boolean;
  censorIntoStandardRepresentableValues?: boolean;
  globals?: GlobalsWithStrings;
  onParseError?: (error: ParseError) => void;
}
export class ParseError extends Error {
  constructor(message: string, start: number, end: number);
  sourceStart: number;
  sourceEnd: number;
}
export class ParseErrorWithComponentValues extends ParseError {
  constructor(message: string, values: ComponentValue[]);
  componentValues: ComponentValue[];
}
export const ParseErrorMessage: {
  UnexpectedAdditionOfDimensionOrPercentageWithNumber: string;
  UnexpectedSubtractionOfDimensionOrPercentageWithNumber: string;
};
export const mathFunctionNames: Set<string>;
export function calc(css: string, options?: conversionOptions): string;
export function calcFromComponentValues(
  lists: ComponentValue[][],
  options?: conversionOptions,
): ComponentValue[][];
