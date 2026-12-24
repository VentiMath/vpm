declare function picomatch(
  pattern: picomatch.Pattern,
  options?: picomatch.Options,
): picomatch.Matcher;
declare namespace picomatch {
  type Pattern = string | readonly string[];
  type Matcher = (path: string) => boolean;
  interface Options {
    basename?: boolean;
    matchBase?: boolean;
    dot?: boolean;
    nocase?: boolean;
    nobrace?: boolean;
    noext?: boolean;
    noextglob?: boolean;
    noglobstar?: boolean;
    nonegate?: boolean;
    posix?: boolean;
    windows?: boolean;
    strictSlashes?: boolean;
    maxLength?: number;
    ignore?: Pattern;
    format?: (path: string) => string;
  }
  interface ScanOptions extends Options {
    parts?: boolean;
    scanToEnd?: boolean;
    unescape?: boolean;
  }
  interface ScanResult {
    input: string;
    prefix: string;
    start: number;
    base: string;
    glob: string;
    isBrace: boolean;
    isBracket: boolean;
    isGlob: boolean;
    isExtglob: boolean;
    isGlobstar: boolean;
    negated: boolean;
    negatedExtglob: boolean;
    parts?: string[];
    slashes?: number[];
  }
  function scan(pattern: string, options?: ScanOptions): ScanResult;
  function isMatch(path: string, pattern: Pattern, options?: Options): boolean;
  function matchBase(
    path: string,
    pattern: Pattern,
    options?: Options,
  ): boolean;
}
export = picomatch;
