import { CSSStyleDeclaration } from "vcssstyle";
export { CSSStyleDeclaration };
export interface Options {
  media?: string | MediaList;
  disabled?: boolean;
  ownerNode?: unknown;
  title?: string;
  href?: string;
  globalObject?: object;
}
export declare class CSSRuleList<R extends CSSRule = CSSRule> extends Array<R> {
  item(index: number): R | null;
}
export declare class MediaList extends Array<string> {
  mediaText: string;
  appendMedium(value: string): void;
  deleteMedium(value: string): void;
  item(index: number): string | null;
}
export declare class StyleSheet {
  constructor(options?: Options);
  disabled: boolean;
  readonly href: string | null;
  readonly media: MediaList;
  readonly ownerNode: unknown;
  readonly parentStyleSheet: CSSStyleSheet | null;
  readonly title: string | null;
  readonly type: "text/css";
}
export declare class CSSStyleSheet extends StyleSheet {
  readonly cssRules: CSSRuleList;
  readonly rules: CSSRuleList;
  readonly ownerRule: CSSRule | null;
  insertRule(text: string, index?: number): number;
  deleteRule(index?: number): void;
  removeRule(index?: number): void;
  addRule(selector: string, body: string, index?: number): number;
  replaceSync(css: string): void;
  replace(css: string): Promise<this>;
}
export declare class CSSRule {
  readonly parentStyleSheet: CSSStyleSheet | null;
  readonly parentRule: CSSRule | null;
  readonly cssText: string;
  readonly type: number;
  static readonly UNKNOWN_RULE: 0;
  readonly UNKNOWN_RULE: 0;
  static readonly STYLE_RULE: 1;
  readonly STYLE_RULE: 1;
  static readonly CHARSET_RULE: 2;
  readonly CHARSET_RULE: 2;
  static readonly IMPORT_RULE: 3;
  readonly IMPORT_RULE: 3;
  static readonly MEDIA_RULE: 4;
  readonly MEDIA_RULE: 4;
  static readonly FONT_FACE_RULE: 5;
  readonly FONT_FACE_RULE: 5;
  static readonly PAGE_RULE: 6;
  readonly PAGE_RULE: 6;
  static readonly KEYFRAMES_RULE: 7;
  readonly KEYFRAMES_RULE: 7;
  static readonly KEYFRAME_RULE: 8;
  readonly KEYFRAME_RULE: 8;
  static readonly MARGIN_RULE: 9;
  readonly MARGIN_RULE: 9;
  static readonly NAMESPACE_RULE: 10;
  readonly NAMESPACE_RULE: 10;
  static readonly COUNTER_STYLE_RULE: 11;
  readonly COUNTER_STYLE_RULE: 11;
  static readonly SUPPORTS_RULE: 12;
  readonly SUPPORTS_RULE: 12;
  static readonly DOCUMENT_RULE: 13;
  readonly DOCUMENT_RULE: 13;
  static readonly FONT_FEATURE_VALUES_RULE: 14;
  readonly FONT_FEATURE_VALUES_RULE: 14;
  static readonly VIEWPORT_RULE: 15;
  readonly VIEWPORT_RULE: 15;
  static readonly REGION_STYLE_RULE: 16;
  readonly REGION_STYLE_RULE: 16;
  static readonly CONTAINER_RULE: 17;
  readonly CONTAINER_RULE: 17;
  static readonly LAYER_BLOCK_RULE: 18;
  readonly LAYER_BLOCK_RULE: 18;
  static readonly STARTING_STYLE_RULE: 1002;
  readonly STARTING_STYLE_RULE: 1002;
}
export declare class CSSGroupingRule extends CSSRule {
  readonly cssRules: CSSRuleList;
  insertRule(text: string, index?: number): number;
  deleteRule(index: number): void;
}
export declare class CSSNestedDeclarations extends CSSRule {
  readonly style: CSSStyleDeclaration;
}
export declare class CSSStyleRule extends CSSGroupingRule {
  selectorText: string;
  readonly style: CSSStyleDeclaration;
}
export declare class CSSConditionRule extends CSSGroupingRule {
  conditionText: string;
}
export declare class CSSMediaRule extends CSSConditionRule {
  readonly media: MediaList;
}
export declare class CSSSupportsRule extends CSSConditionRule {}
export declare class CSSContainerRule extends CSSConditionRule {
  readonly containerName: string;
  readonly containerQuery: string;
}
export declare class CSSScopeRule extends CSSGroupingRule {
  start: string | null;
  end: string | null;
}
export declare class CSSLayerBlockRule extends CSSGroupingRule {
  name: string;
}
export declare class CSSLayerStatementRule extends CSSRule {
  readonly nameList: string[];
}
export declare class CSSStartingStyleRule extends CSSGroupingRule {}
export declare class CSSImportRule extends CSSRule {
  href: string;
  readonly media: MediaList;
  styleSheet: CSSStyleSheet | null;
}
export declare class CSSNamespaceRule extends CSSRule {
  prefix: string;
  namespaceURI: string;
}
export declare class CSSFontFaceRule extends CSSRule {
  readonly style: CSSStyleDeclaration;
}
export declare class CSSKeyframeRule extends CSSRule {
  keyText: string;
  readonly style: CSSStyleDeclaration;
}
export declare class CSSKeyframesRule extends CSSGroupingRule {
  name: string;
  appendRule(text: string): void;
  deleteRule(key: string | number): void;
  findRule(key: string): CSSKeyframeRule | null;
}
export declare function parse(
  text: string,
  options?: Options,
  onError?: (error: SyntaxError) => void,
): CSSStyleSheet;
export declare function setup(options?: Options): typeof import("./index.cjs");
declare const api: typeof import("./index.cjs");
export default api;
