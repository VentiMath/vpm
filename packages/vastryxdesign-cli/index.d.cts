export type Command =
  | "component"
  | "hook"
  | "template"
  | "build"
  | "docs"
  | "theme"
  | "search"
  | "doctor";
export interface Options {
  cwd?: string;
  type?: "page" | "block";
  props?: boolean;
  limit?: number;
}
export interface Result<T = unknown> {
  apiVersion: 1;
  type: string;
  data: T;
  package?: string;
  meta: {
    answeredBy: { "vastryxdesign-cli": string; core: string; copy: "catalog" };
  };
}
export interface Match {
  domain: "component" | "hook" | "block" | "page" | "docs";
  name: string;
  description?: string;
  score: number;
  command: string;
  package: string;
}
export interface Doctor {
  version: string;
  declared: string | null;
  theme: string | null;
  warnings: string[];
  imports: {
    file: string;
    line: number;
    from: string;
    name: string;
    local: string;
    command: string;
  }[];
}
export const version: string;
export function query(
  command: "search",
  args: readonly string[],
  options?: Options,
): Result<{ query: string; matchCount: number; results: Match[] }>;
export function query(
  command: "doctor",
  args?: readonly string[],
  options?: Options,
): Result<Doctor>;
export function query(
  command: Command,
  args?: readonly string[],
  options?: Options,
): Result;
export interface ExecuteOptions extends Options {
  skeleton?: boolean;
  overwrite?: boolean;
  list?: boolean;
  from?: string;
  apply?: boolean;
  codemod?: string;
  skipCodemod?: string | readonly string[];
  path?: string;
  name?: string;
  out?: string;
  check?: boolean;
}
export function execute(
  command: Command | "upgrade",
  args?: readonly string[],
  options?: ExecuteOptions,
): Result;
