import {
  type Color,
  mapGamut,
  OKLCH_to_XYZ_D50,
  XYZ_D50_to_sRGB,
  sRGB_to_XYZ_D50,
  XYZ_D50_to_OKLCH,
} from "vcsstools-color-helpers";
const rgb: Color = mapGamut(
  [0.6, 0.1, 30],
  (c) => XYZ_D50_to_sRGB(OKLCH_to_XYZ_D50(c)),
  (c) => XYZ_D50_to_OKLCH(sRGB_to_XYZ_D50(c)),
);
