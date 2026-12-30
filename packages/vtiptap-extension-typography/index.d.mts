import type { Extension, InputRule } from "@tiptap/core";
type Shorthand =
  | "emDash"
  | "ellipsis"
  | "openDoubleQuote"
  | "closeDoubleQuote"
  | "openSingleQuote"
  | "closeSingleQuote"
  | "leftArrow"
  | "rightArrow"
  | "copyright"
  | "trademark"
  | "servicemark"
  | "registeredTrademark"
  | "oneHalf"
  | "plusMinus"
  | "notEqual"
  | "laquo"
  | "raquo"
  | "multiplication"
  | "superscriptTwo"
  | "superscriptThree"
  | "oneQuarter"
  | "threeQuarters";
export interface DirectionalQuotes {
  open: string;
  close: string;
}
export interface TypographyOptions extends Record<Shorthand, string | false> {
  doubleQuotes?: { rtl?: DirectionalQuotes };
  singleQuotes?: { rtl?: DirectionalQuotes };
}
type RuleFactory = (override?: string) => InputRule;
export declare const emDash: RuleFactory;
export declare const ellipsis: RuleFactory;
export declare const openDoubleQuote: RuleFactory;
export declare const closeDoubleQuote: RuleFactory;
export declare const openSingleQuote: RuleFactory;
export declare const closeSingleQuote: RuleFactory;
export declare const leftArrow: RuleFactory;
export declare const rightArrow: RuleFactory;
export declare const copyright: RuleFactory;
export declare const trademark: RuleFactory;
export declare const servicemark: RuleFactory;
export declare const registeredTrademark: RuleFactory;
export declare const oneHalf: RuleFactory;
export declare const plusMinus: RuleFactory;
export declare const notEqual: RuleFactory;
export declare const laquo: RuleFactory;
export declare const raquo: RuleFactory;
export declare const multiplication: RuleFactory;
export declare const superscriptTwo: RuleFactory;
export declare const superscriptThree: RuleFactory;
export declare const oneQuarter: RuleFactory;
export declare const threeQuarters: RuleFactory;
export declare const Typography: Extension<TypographyOptions>;
export default Typography;
