export interface Options {
  format?: string;
  alpha?: boolean;
  currentColor?: string;
  customProperty?: Record<string, string | ((key: string) => string)>;
  dimension?: Record<string, number | ((unit: string) => number)>;
  colorScheme?: string;
  d50?: boolean;
  delimiter?: string | string[];
  nullable?: boolean;
  preserveComment?: boolean;
}
export type ColorChannels = [number, number, number, number];
export function resolve(value: string, options?: Options): string | null;
export function resolveGradient(value: string, options?: Options): string;
type ReadChannels = (value: string, options?: Options) => ColorChannels;
export declare const convert: {
  numberToHex(value: number): string;
  colorToHex(value: string, options?: Options): string | null;
  colorToA98Rgb: ReadChannels;
  colorToDisplayP3: ReadChannels;
  colorToDisplayP3Linear: ReadChannels;
  colorToHsl: ReadChannels;
  colorToHwb: ReadChannels;
  colorToLab: ReadChannels;
  colorToLch: ReadChannels;
  colorToOklab: ReadChannels;
  colorToOklch: ReadChannels;
  colorToProphotoRgb: ReadChannels;
  colorToRec2020: ReadChannels;
  colorToRgb: ReadChannels;
  colorToSrgb: ReadChannels;
  colorToXyz: ReadChannels;
  colorToXyzD50: ReadChannels;
};
export declare const utils: {
  cssCalc(value: string, options?: Options): string;
  cssVar(value: string, options?: Options): string;
  resolveGradient: typeof resolveGradient;
  extractDashedIdent(value: string): string[];
  isColor(value: unknown, options?: Options): boolean;
  isGradient(value: string, options?: Options): boolean;
  splitValue(value: string, options?: Options): string[];
  resolveLengthInPixels(
    value: number | string,
    unit: string | undefined,
    options?: Options,
  ): number;
};
