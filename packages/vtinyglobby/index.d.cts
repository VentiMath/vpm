import type { FSLike } from "vfdir";
export type FileSystemAdapter = FSLike;
export interface GlobOptions {
  cwd?: string | { readonly href: string; readonly protocol: string };
  signal?: { readonly aborted: boolean };
  fs?: FileSystemAdapter;
  patterns?: string | readonly string[];
  ignore?: string | readonly string[];
  deep?: number;
  absolute?: boolean;
  braceExpansion?: boolean;
  caseSensitiveMatch?: boolean;
  dot?: boolean;
  expandDirectories?: boolean;
  extglob?: boolean;
  followSymbolicLinks?: boolean;
  globstar?: boolean;
  onlyDirectories?: boolean;
  onlyFiles?: boolean;
}
export function glob(
  patterns: string | readonly string[],
  options?: Omit<GlobOptions, "patterns">,
): Promise<string[]>;
export function glob(options: GlobOptions): Promise<string[]>;
export function globSync(
  patterns: string | readonly string[],
  options?: Omit<GlobOptions, "patterns">,
): string[];
export function globSync(options: GlobOptions): string[];
export function escapePath(input: string): string;
export function convertPathToPattern(input: string): string;
export function isDynamicPattern(
  input: string,
  options?: Pick<GlobOptions, "caseSensitiveMatch">,
): boolean;
