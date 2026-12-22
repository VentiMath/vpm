export type Theme = Record<
  "comment" | "content" | "prop" | "tag" | "value",
  string
>;
export type Colors = Record<keyof Theme, { open: string; close: string }>;
export type Refs = unknown[];
export type CompareKeys = ((a: string, b: string) => number) | null | undefined;
export interface Options {
  callToJSON: boolean;
  compareKeys: CompareKeys;
  escapeRegex: boolean;
  escapeString: boolean;
  highlight: boolean;
  indent: number;
  maxDepth: number;
  maxWidth: number;
  min: boolean;
  plugins: Plugins;
  printBasicPrototype: boolean;
  printFunctionName: boolean;
  theme: Theme;
}
export type OptionsReceived = Partial<Omit<Options, "theme">> & {
  theme?: Partial<Theme>;
};
export type PrettyFormatOptions = OptionsReceived;
export type Config = Omit<Options, "theme" | "highlight" | "indent"> & {
  indent: string;
  spacingInner: string;
  spacingOuter: string;
  colors: Colors;
};
export type Printer = (
  value: unknown,
  config: Config,
  indentation: string,
  depth: number,
  refs: Refs,
  converted?: boolean,
) => string;
export interface NewPlugin {
  test(value: unknown): boolean;
  serialize(
    value: any,
    config: Config,
    indentation: string,
    depth: number,
    refs: Refs,
    printer: Printer,
  ): string;
}
export interface OldPlugin {
  test(value: unknown): boolean;
  print(
    value: any,
    print: (child: unknown) => string,
    indent: (value: string) => string,
    options: { edgeSpacing: string; min: boolean; spacing: string },
    colors: Colors,
  ): string;
}
export type Plugin = NewPlugin | OldPlugin;
export type Plugins = Plugin[];
export const DEFAULT_OPTIONS: Readonly<Options>;
export const plugins: Readonly<{
  DOMCollection: NewPlugin;
  DOMElement: NewPlugin;
}>;
export function format(value: unknown, options?: OptionsReceived): string;
export default format;
