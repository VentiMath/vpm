export type Color = [number, number, number];
export type ColorTransform = (input: Color) => Color;
export declare const namedColors: Record<string, Color>;
export declare function inGamut(color: Color): boolean;
export declare function contrast_ratio_wcag_2_1(a: Color, b: Color): number;
export declare function mapGamut(
  input: Color,
  encode: ColorTransform,
  decode: ColorTransform,
): Color;
export declare function mapGamutRayTrace(
  input: Color,
  toLinear: ColorTransform,
  fromLinear: ColorTransform,
): Color;
export declare const lin_sRGB: ColorTransform;
export declare const gam_sRGB: ColorTransform;
export declare const lin_P3: ColorTransform;
export declare const gam_P3: ColorTransform;
export declare const XYZ_D50_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_XYZ_D65: ColorTransform;
export declare const XYZ_D65_to_XYZ_D50: ColorTransform;
export declare const XYZ_D50_to_XYZ_D65: ColorTransform;
export declare const sRGB_to_XYZ_D65: ColorTransform;
export declare const sRGB_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_sRGB: ColorTransform;
export declare const XYZ_D50_to_sRGB: ColorTransform;
export declare const lin_sRGB_to_XYZ_D65: ColorTransform;
export declare const lin_sRGB_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_lin_sRGB: ColorTransform;
export declare const XYZ_D50_to_lin_sRGB: ColorTransform;
export declare const lin_sRGB_to_XYZ: ColorTransform;
export declare const XYZ_to_lin_sRGB: ColorTransform;
export declare const P3_to_XYZ_D65: ColorTransform;
export declare const P3_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_P3: ColorTransform;
export declare const XYZ_D50_to_P3: ColorTransform;
export declare const lin_P3_to_XYZ_D65: ColorTransform;
export declare const lin_P3_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_lin_P3: ColorTransform;
export declare const XYZ_D50_to_lin_P3: ColorTransform;
export declare const lin_P3_to_XYZ: ColorTransform;
export declare const XYZ_to_lin_P3: ColorTransform;
export declare const a98_RGB_to_XYZ_D65: ColorTransform;
export declare const a98_RGB_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_a98_RGB: ColorTransform;
export declare const XYZ_D50_to_a98_RGB: ColorTransform;
export declare const rec_2020_to_XYZ_D65: ColorTransform;
export declare const rec_2020_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_rec_2020: ColorTransform;
export declare const XYZ_D50_to_rec_2020: ColorTransform;
export declare const ProPhoto_RGB_to_XYZ_D65: ColorTransform;
export declare const ProPhoto_RGB_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_ProPhoto: ColorTransform;
export declare const XYZ_D50_to_ProPhoto: ColorTransform;
export declare const Lab_to_XYZ_D65: ColorTransform;
export declare const Lab_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_Lab: ColorTransform;
export declare const XYZ_D50_to_Lab: ColorTransform;
export declare const LCH_to_XYZ_D65: ColorTransform;
export declare const LCH_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_LCH: ColorTransform;
export declare const XYZ_D50_to_LCH: ColorTransform;
export declare const OKLab_to_XYZ_D65: ColorTransform;
export declare const OKLab_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_OKLab: ColorTransform;
export declare const XYZ_D50_to_OKLab: ColorTransform;
export declare const OKLCH_to_XYZ_D65: ColorTransform;
export declare const OKLCH_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_OKLCH: ColorTransform;
export declare const XYZ_D50_to_OKLCH: ColorTransform;
export declare const OKLab_to_OKLCH: ColorTransform;
export declare const OKLCH_to_OKLab: ColorTransform;
export declare const XYZ_to_OKLab: ColorTransform;
export declare const OKLab_to_XYZ: ColorTransform;
export declare const HSL_to_XYZ_D65: ColorTransform;
export declare const HSL_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_HSL: ColorTransform;
export declare const XYZ_D50_to_HSL: ColorTransform;
export declare const HWB_to_XYZ_D65: ColorTransform;
export declare const HWB_to_XYZ_D50: ColorTransform;
export declare const XYZ_D65_to_HWB: ColorTransform;
export declare const XYZ_D50_to_HWB: ColorTransform;
export declare const clip: ColorTransform;
