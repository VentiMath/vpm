declare function range(
  start: string | number,
  end?: string | number,
  options?: range.Options,
): string;
declare namespace range {
  interface Options {
    wrap?: boolean;
    capture?: boolean;
    shorthand?: boolean;
    strictZeros?: boolean;
    relaxZeros?: boolean;
  }
  function clearCache(): void;
}
export = range;
