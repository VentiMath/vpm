"use strict";
// A single interchange white avoids a separate function for every pair of spaces.
const colors = require("vcsstools-color-helpers");
const route = new Map(
  Object.entries({
    hex: "sRGB",
    rgb: "sRGB",
    srgb: "sRGB",
    "srgb-linear": "lin_sRGB",
    "display-p3": "P3",
    "display-p3-linear": "lin_P3",
    "a98-rgb": "a98_RGB",
    "prophoto-rgb": "ProPhoto_RGB",
    rec2020: "rec_2020",
    "xyz-d50": "XYZ_D50",
    "xyz-d65": "XYZ_D65",
    lab: "Lab",
    lch: "LCH",
    oklab: "OKLab",
    oklch: "OKLCH",
    hsl: "HSL",
    hwb: "HWB",
  }),
);
function convert(channels, from, to) {
  const source = route.get(from),
    dest = route.get(to);
  if (!source || !dest) throw new TypeError("Unknown CSS color space");
  if (source === dest) return channels.slice();
  // Lightness at either endpoint makes the opponent axes powerless.
  if ((from==="oklab"||from==="oklch"||from==="lab"||from==="lch") &&
      (channels[0]===0||channels[0]===(from.startsWith("ok")?1:100))) channels=[channels[0],0,0]
  const input = channels.some(Number.isNaN)
    ? channels.map((v) => (Number.isNaN(v) ? 0 : v))
    : channels;
  const xyz = colors[source + "_to_XYZ_D65"](input);
  return colors["XYZ_D65_to_" + (dest === "ProPhoto_RGB" ? "ProPhoto" : dest)](
    xyz,
  );
}
function present(color, to) {
  const v = convert(color.channels, color.colorNotation, to);
  for (let i = 0; i < 3; i++) if (Number.isNaN(v[i])) v[i] = 0;
  return v;
}
function rgb(color, space = "srgb", map = true) {
  const channels = present(color, space);
  if (!map || colors.inGamut(channels)) return colors.clip(channels);
  const linear = space + "-linear";
  const mapped = colors.mapGamutRayTrace(
    present(color, "oklch"),
    (x) => convert(x, "oklch", linear),
    (x) => convert(x, linear, "oklch"),
  );
  return colors.gam_sRGB(mapped);
}
module.exports = { convert, present, rgb };
