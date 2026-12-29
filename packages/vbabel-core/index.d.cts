import type { Node, NodePath, Scope, Visitor } from "vbabel-traverse";
import type { File as Tree, ParserOptions } from "vbabel-parser";
export * as types from "vbabel-types";
export { generate } from "vbabel-generator";
export { tokTypes } from "vbabel-parser";
export { default as traverse } from "vbabel-traverse";
export const template: typeof import("vbabel-template").default;
export const version: string, DEFAULT_EXTENSIONS: readonly string[];
export function getEnv(fallback?: string): string;
export type Filter =
  | string
  | RegExp
  | ((
      filename: string | undefined,
      context: { envName: string; dirname: string; caller?: Caller },
    ) => boolean);
export interface Caller {
  name: string;
  [option: string]: unknown;
}
export interface TransformOptions {
  filename?: string;
  cwd?: string;
  root?: string;
  sourceType?: "module" | "script" | "unambiguous";
  sourceMaps?: boolean | "inline" | "both";
  inputSourceMap?: object;
  sourceFileName?: string;
  sourceRoot?: string;
  code?: boolean;
  ast?: boolean;
  cloneInputAst?: boolean;
  compact?: boolean;
  comments?: boolean;
  babelrc?: false;
  configFile?: false;
  envName?: string;
  caller?: Caller;
  plugins?: readonly PluginItem[];
  presets?: readonly PresetItem[];
  parserOpts?: ParserOptions;
  generatorOpts?: Record<string, unknown>;
  env?: Record<string, TransformOptions>;
  overrides?: TransformOptions[];
  include?: Filter | Filter[];
  exclude?: Filter | Filter[];
  only?: Filter[];
  ignore?: Filter[];
  test?: Filter | Filter[];
  targets?: string | string[] | Record<string, string | number | boolean>;
  assumptions?: Record<string, boolean>;
}
export class File {
  constructor(
    options: TransformOptions,
    input: { ast: Tree; code: string; inputMap?: object },
  );
  path: NodePath;
  scope: Scope;
  opts: TransformOptions;
  ast: Tree;
  code: string;
  metadata: Record<string, unknown>;
  addHelper(name: string): Node;
  availableHelper(name: string, range?: string): boolean;
  get(name: string): unknown;
  set(name: string, value: unknown): void;
  has(name: string): boolean;
  buildCodeFrameError(
    node: Node,
    message: string,
    kind?: ErrorConstructor,
  ): Error;
}
export interface PluginPass {
  file: File;
  opts: Record<string, unknown>;
  filename?: string;
  cwd: string;
  key: string;
  isAsync: boolean;
  get(name: string): unknown;
  set(name: string, value: unknown): void;
  addHelper(name: string): Node;
  availableHelper(name: string, range?: string): boolean;
}
export interface PluginObj {
  name?: string;
  visitor?: Visitor<PluginPass>;
  inherits?: PluginFactory;
  manipulateOptions?(opts: TransformOptions, parser: ParserOptions): void;
  pre?(this: PluginPass, file: File): void | Promise<void>;
  post?(this: PluginPass, file: File): void | Promise<void>;
}
export interface PluginAPI {
  types: typeof import("vbabel-types");
  template: typeof template;
  traverse: typeof import("vbabel-traverse").default;
  version: string;
  assertVersion(range: string | number): void;
  env(): string;
  env(name: string | string[]): boolean;
  caller<T>(select: (caller: Caller | undefined) => T): T;
  targets(): Record<string, string>;
  assumption(name: string): boolean | undefined;
  addExternalDependency(path: string): void;
  cache(key: boolean | (() => unknown)): unknown;
}
export type PluginFactory = (
  api: PluginAPI,
  opts: Record<string, unknown>,
  dirname: string,
) => PluginObj;
export type PresetFactory = (
  api: PluginAPI,
  opts: Record<string, unknown>,
  dirname: string,
) => TransformOptions;
export type PluginItem =
  | PluginObj
  | PluginFactory
  | ConfigItem
  | readonly [PluginFactory | PluginObj, object | false, string?];
export type PresetItem =
  | TransformOptions
  | PresetFactory
  | ConfigItem
  | readonly [PresetFactory | TransformOptions, object | false, string?];
export interface ConfigItem {
  value: object;
  name?: string;
  options: object;
  dirname: string;
}
export interface ConfigItemOptions {
  dirname?: string;
  type?: "plugin" | "preset";
}
export interface PartialConfig {
  options: TransformOptions;
  hasFilesystemConfig(): boolean;
  files: Set<string>;
  fileHandling: string;
}
export interface TransformResult {
  code: string | null;
  map: {
    sources: string[];
    sourcesContent?: string[];
    mappings: string;
  } | null;
  ast: Tree | null;
  metadata: Record<string, unknown>;
  options: TransformOptions;
  sourceType: string;
  externalDependencies: Set<string>;
}
export function buildExternalHelpers(
  names?: readonly string[],
  format?: "var" | "module",
): string;
export type Callback<T> = (err: Error | null, value?: T) => void;
export function transformSync(
  code: string,
  options?: TransformOptions,
): TransformResult | null;
export function transformAsync(
  code: string,
  options?: TransformOptions,
): Promise<TransformResult | null>;
export function transform(
  code: string,
  options: TransformOptions,
  callback: Callback<TransformResult | null>,
): void;
export function transform(
  code: string,
  callback: Callback<TransformResult | null>,
): void;
export function transformFromAstSync(
  ast: Node,
  code: string,
  options?: TransformOptions,
): TransformResult | null;
export function transformFromAstAsync(
  ast: Node,
  code: string,
  options?: TransformOptions,
): Promise<TransformResult | null>;
export function transformFromAst(
  ast: Node,
  code: string,
  options: TransformOptions,
  callback: Callback<TransformResult | null>,
): void;
export function transformFromAst(
  ast: Node,
  code: string,
  callback: Callback<TransformResult | null>,
): void;
export function transformFileSync(
  filename: string,
  options?: TransformOptions,
): TransformResult | null;
export function transformFileAsync(
  filename: string,
  options?: TransformOptions,
): Promise<TransformResult | null>;
export function transformFile(
  filename: string,
  options: TransformOptions,
  callback: Callback<TransformResult | null>,
): void;
export function transformFile(
  filename: string,
  callback: Callback<TransformResult | null>,
): void;
export function parseSync(
  text: string,
  options?: TransformOptions,
): Tree | null;
export function parseAsync(
  text: string,
  options?: TransformOptions,
): Promise<Tree | null>;
export function parse(
  text: string,
  options: TransformOptions,
  callback: Callback<Tree | null>,
): void;
export function parse(text: string, callback: Callback<Tree | null>): void;
export function loadOptionsSync(
  options?: TransformOptions,
): TransformOptions | null;
export function loadOptionsAsync(
  options?: TransformOptions,
): Promise<TransformOptions | null>;
export function loadOptions(
  options: TransformOptions,
  callback: Callback<TransformOptions | null>,
): void;
export function loadOptions(callback: Callback<TransformOptions | null>): void;
export function loadPartialConfigSync(
  options?: TransformOptions,
): PartialConfig | null;
export function loadPartialConfigAsync(
  options?: TransformOptions,
): Promise<PartialConfig | null>;
export function loadPartialConfig(
  options: TransformOptions,
  callback: Callback<PartialConfig | null>,
): void;
export function loadPartialConfig(
  callback: Callback<PartialConfig | null>,
): void;
export function createConfigItemSync(
  value: PluginItem | PresetItem,
  options?: ConfigItemOptions,
): ConfigItem | null;
export function createConfigItemAsync(
  value: PluginItem | PresetItem,
  options?: ConfigItemOptions,
): Promise<ConfigItem | null>;
export function createConfigItem(
  value: PluginItem | PresetItem,
  options: ConfigItemOptions,
  callback: Callback<ConfigItem | null>,
): void;
export function createConfigItem(
  value: PluginItem | PresetItem,
  callback: Callback<ConfigItem | null>,
): void;
