export type StyleValue = string | number | boolean | null | undefined;
export type StyleRule = Readonly<Record<string, StyleValue>>;
export type StyleInput =
  | StyleRule
  | boolean
  | null
  | undefined
  | readonly StyleInput[];
export type StyleResult = [
  className: string,
  style: Record<string, StyleValue> | null,
  source: string,
];
export interface StyleOptions {
  disableMix?: boolean;
  disableCache?: boolean;
  transform?: (
    rule: StyleRule | true,
  ) => StyleRule | boolean | null | undefined;
}
export interface StyleMerge {
  (...rules: StyleInput[]): StyleResult;
}
export declare const styleq: StyleMerge & {
  factory(options?: StyleOptions): StyleMerge;
};
