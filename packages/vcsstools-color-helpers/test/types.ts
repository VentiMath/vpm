import h = require("vcsstools-color-helpers");
const green: h.Color = h.namedColors.green;
const result: boolean = h.inGamut(h.clip(green));
// @ts-expect-error CSS colors have three coordinates
h.lin_sRGB([1, 2]);
