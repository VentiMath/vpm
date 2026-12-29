import Color, { type Channel, type Space } from "vcolorjs-io";
const css: Space = "display-p3";
const c: Color = new Color({ space: css, coords: [1, 0, 0] });
const red: Channel = c.to("srgb").get({ space: "srgb", coordId: "red" });
const a: string = c
  .mix(c, 0.5, { space: "hsl", hue: "shorter" })
  .toString({ inGamut: false });
