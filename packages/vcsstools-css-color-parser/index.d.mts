import type {
  ComponentValue,
  FunctionNode,
} from "vcsstools-css-parser-algorithms";
import type { Color } from "vcsstools-color-helpers";
export enum ColorNotation {
  A98_RGB = "a98-rgb",
  Display_P3 = "display-p3",
  Linear_Display_P3 = "display-p3-linear",
  HEX = "hex",
  HSL = "hsl",
  HWB = "hwb",
  LCH = "lch",
  Lab = "lab",
  Linear_sRGB = "srgb-linear",
  OKLCH = "oklch",
  OKLab = "oklab",
  ProPhoto_RGB = "prophoto-rgb",
  RGB = "rgb",
  sRGB = "srgb",
  Rec2020 = "rec2020",
  XYZ_D50 = "xyz-d50",
  XYZ_D65 = "xyz-d65",
}
export enum SyntaxFlag {
  ColorKeyword = "color-keyword",
  HasAlpha = "has-alpha",
  HasDimensionValues = "has-dimension-values",
  HasNoneKeywords = "has-none-keywords",
  HasNumberValues = "has-number-values",
  HasPercentageAlpha = "has-percentage-alpha",
  HasPercentageValues = "has-percentage-values",
  HasVariableAlpha = "has-variable-alpha",
  Hex = "hex",
  LegacyHSL = "legacy-hsl",
  LegacyRGB = "legacy-rgb",
  NamedColor = "named-color",
  RelativeColorSyntax = "relative-color-syntax",
  ColorMix = "color-mix",
  ColorMixVariadic = "color-mix-variadic",
  ContrastColor = "contrast-color",
  RelativeAlphaSyntax = "relative-alpha-syntax",
  Experimental = "experimental",
}
export interface ColorData {
  colorNotation: ColorNotation;
  channels: Color;
  alpha: number | ComponentValue;
  syntaxFlags: Set<SyntaxFlag>;
}
export function color(component: ComponentValue): ColorData | false;
export function computedValue(
  data: ColorData,
  convertHslOrHwbToRGB?: boolean,
): string;
export function colorDataFitsRGB_Gamut(data: ColorData): boolean;
export function colorDataFitsDisplayP3_Gamut(data: ColorData): boolean;
export function serializeRGB(
  data: ColorData,
  gamutMapping?: boolean,
): FunctionNode;
export function serializeOKLCH(data: ColorData): FunctionNode;
export function serializeHSL(
  data: ColorData,
  gamutMapping?: boolean,
): FunctionNode;
export function serializeP3(
  data: ColorData,
  gamutMapping?: boolean,
): FunctionNode;
