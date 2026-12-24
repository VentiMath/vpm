import type { AsyncSeriesBailHook, AsyncSeriesHook, SyncHook } from "vtapable";
export interface FileStats {
  isFile(): boolean;
  isDirectory(): boolean;
}
export interface FileSystem {
  statSync(path: string): FileStats;
  realpathSync(path: string): string;
  readFileSync(path: string, encoding: "utf8"): string;
}
export class CachedInputFileSystem implements FileSystem {
  constructor(fs: FileSystem, duration: number);
  purge(changed?: string | Iterable<string>): void;
  statSync(path: string): FileStats;
  realpathSync(path: string): string;
  readFileSync(path: string, encoding: "utf8"): string;
  readJsonSync(path: string): unknown;
}
export interface ResolveOptions {
  fileSystem?: FileSystem;
  useSyncFileSystemCalls?: true;
  extensions?: readonly string[];
  mainFields?: readonly string[];
  mainFiles?: readonly string[];
  modules?: readonly string[];
  conditionNames?: readonly string[];
  symlinks?: boolean;
  fullySpecified?: boolean;
}
export interface ResolveContext {
  fileDependencies?: { add(path: string): unknown };
  missingDependencies?: { add(path: string): unknown };
}
export interface Request {
  context: object;
  path: string;
  request: string;
}
export interface Resolution {
  context: object;
  path: string;
  query: string;
  fragment: string;
}
type Callback = (
  error: Error | null,
  result?: string,
  details?: Resolution,
) => void;
export interface Resolver {
  hooks: {
    resolve: AsyncSeriesBailHook<[Request, ResolveContext], Resolution>;
    resolveStep: SyncHook<[Resolver["hooks"]["resolve"], Request]>;
    noResolve: SyncHook<[Request, Error]>;
    result: AsyncSeriesHook<[Resolution, ResolveContext]>;
  };
  resolve(
    context: object,
    base: string,
    request: string,
    tracking: ResolveContext,
    cb: Callback,
  ): void;
  resolve(context: object, base: string, request: string, cb: Callback): void;
  resolveSync(context: object, base: string, request: string): string;
}
export const ResolverFactory: {
  createResolver(options?: ResolveOptions): Resolver;
};
