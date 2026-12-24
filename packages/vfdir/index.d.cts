import type pm = require("vpicomatch");
export type PathSeparator = "/" | "\\";
export type FilterPredicate = (value: string, isDirectory: boolean) => boolean;
export type ExcludePredicate = (name: string, fullDirectory: string) => boolean;
export type FSLike = Partial<
  Record<
    | "readdir"
    | "readdirSync"
    | "realpath"
    | "realpathSync"
    | "stat"
    | "statSync",
    (...args: any[]) => unknown
  >
>;
export type PathsOutput = string[];
export type ResultCallback<T = PathsOutput> = (
  error: Error | null,
  paths: T,
) => void;
export type GlobMatcher = (value: string) => boolean;
export type GlobFunction = (patterns: string[], ...args: any[]) => GlobMatcher;
export interface Options<F extends GlobFunction = typeof pm> {
  fs?: FSLike;
  pathSeparator?: PathSeparator;
  signal?: { readonly aborted: boolean };
  maxDepth?: number;
  maxFiles?: number;
  includeBasePath?: boolean;
  relativePaths?: boolean;
  resolvePaths?: boolean;
  normalizePath?: boolean;
  excludeFiles?: boolean;
  includeDirs?: boolean;
  suppressErrors?: boolean;
  excludeSymlinks?: boolean;
  resolveSymlinks?: boolean;
  useRealPaths?: boolean;
  filters?: FilterPredicate[];
  exclude?: ExcludePredicate;
  globFunction?: F;
}
export interface Crawl {
  sync(): PathsOutput;
  withPromise(): Promise<PathsOutput>;
  withCallback(callback: ResultCallback): void;
}
export declare class fdir<F extends GlobFunction = typeof pm> {
  constructor(options?: Options<F>);
  withBasePath(): this;
  withRelativePaths(): this;
  withFullPaths(): this;
  withDirs(): this;
  onlyDirs(): this;
  withMaxDepth(depth: number): this;
  withMaxFiles(limit: number): this;
  withErrors(): this;
  withSymlinks(options?: { resolvePaths?: boolean }): this;
  withPathSeparator(separator: PathSeparator): this;
  normalize(): this;
  withAbortSignal(signal: { readonly aborted: boolean }): this;
  filter(predicate: FilterPredicate): this;
  exclude(predicate: ExcludePredicate): this;
  withGlobFunction<G extends GlobFunction>(fn: G): fdir<G>;
  glob(...patterns: string[]): this;
  globWithOptions(
    patterns: string[],
    ...options: F extends (patterns: any, ...args: infer T) => GlobMatcher
      ? T
      : never
  ): this;
  crawl(root?: string): Crawl;
}
export type Fdir = typeof fdir;
