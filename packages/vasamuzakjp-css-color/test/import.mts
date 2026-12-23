import {
  convert,
  resolve,
  utils,
  resolveGradient,
  type ColorChannels,
} from "vasamuzakjp-css-color";
const input = resolve("currentcolor", { currentColor: "white" });
const fg: ColorChannels = convert.colorToRgb(input ?? "white");
const gradient: typeof utils.resolveGradient = resolveGradient;
