export type WidthType = 'neutral' | 'narrow' | 'ambiguous' | 'halfwidth' | 'wide' | 'fullwidth';
export interface Options {
  /** Count ambiguous characters as two columns. Default: false. */
  readonly ambiguousAsWide?: boolean;
}
/** Unicode East Asian Width, not a grapheme or complete terminal string width. */
export declare function eastAsianWidth(codePoint: number, options?: Options): 1 | 2;
export declare function eastAsianWidthType(codePoint: number): WidthType;
