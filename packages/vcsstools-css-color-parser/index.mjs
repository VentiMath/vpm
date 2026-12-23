import parser from "./index.cjs";
export const {
  ColorNotation,
  SyntaxFlag,
  color,
  computedValue,
  colorDataFitsRGB_Gamut,
  colorDataFitsDisplayP3_Gamut,
  serializeRGB,
  serializeHSL,
  serializeP3,
  serializeOKLCH,
} = parser;
