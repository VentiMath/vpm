declare namespace wrapAnsi {
  export type Options = {
    /** Split a long word when it cannot fit a whole row. */
    readonly hard?: boolean;
    /** Set false to fill a row before breaking any word. */
    readonly wordWrap?: boolean;
    /** Remove leading and trailing spaces from each output line. */
    readonly trim?: boolean;
  };
}
declare function wrapAnsi(
  input: string,
  columns: number,
  options?: wrapAnsi.Options,
): string;
export = wrapAnsi;
