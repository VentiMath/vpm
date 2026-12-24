declare namespace measure {
  interface TruncationOptions {
    limit?: number;
    ellipsis?: string;
    ellipsisWidth?: number;
  }
  interface WidthOptions {
    tabWidth?: number;
    controlWidth?: number;
    emojiWidth?: number;
    regularWidth?: number;
    wideWidth?: number;
  }
  interface Result {
    width: number;
    index: number;
    truncated: boolean;
    ellipsed: boolean;
  }
}
declare function measure(
  input: string,
  truncate?: measure.TruncationOptions,
  options?: measure.WidthOptions,
): measure.Result;
export = measure;
