export type Resolver = (
  id: string,
  base: string,
) => Promise<string | false | undefined>;
export interface CompileOptions {
  base: string;
  from?: string;
  onDependency(file: string): void;
  customCssResolver?: Resolver;
  customJsResolver?: Resolver;
  polyfills?: number;
  shouldRewriteUrls?: boolean;
}
interface Source {
  url: string | null;
  content: string | null;
  ignore: boolean;
}
interface Position {
  line: number;
  column: number;
}
export interface DecodedSourceMap {
  file: string | null;
  sources: Source[];
  mappings: {
    name: string | null;
    generatedPosition: Position;
    originalPosition: (Position & { source: Source }) | null;
  }[];
}
export interface SourceMap {
  readonly raw: string;
  readonly inline: string;
  comment(url: string): string;
}
export interface OptimizeOptions {
  file?: string;
  map?: string;
  minify?: boolean;
}
export interface TransformResult {
  code: string;
  map: string | undefined;
}
interface Pattern {
  base: string;
  pattern: string;
}
export interface Compiler {
  sources: (Pattern & { negated: boolean })[];
  root: Pattern | null | "none";
  features: number;
  build(candidates: string[]): string;
  buildSourceMap(): DecodedSourceMap;
}
export function compile(
  input: string,
  options: CompileOptions,
): Promise<Compiler>;
export function loadModule(
  id: string,
  base: string,
  onDependency: (file: string) => void,
  customJsResolver?: Resolver,
): Promise<{ base: string; path: string; module: unknown }>;
export function optimize(
  input: string,
  options?: OptimizeOptions,
): TransformResult;
export function normalizePath(path: string): string;
export function toSourceMap(map: string | DecodedSourceMap): SourceMap;
export const Features: Readonly<
  Record<
    | "None"
    | "AtApply"
    | "AtImport"
    | "JsPluginCompat"
    | "ThemeFunction"
    | "Utilities"
    | "Variants"
    | "AtTheme",
    number
  >
>;
export const Polyfills: Readonly<
  Record<"None" | "AtProperty" | "ColorMix" | "All", number>
>;
