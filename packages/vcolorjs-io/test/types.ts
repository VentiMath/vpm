import namespace = require("vcolorjs-io");
const d = new namespace.default({
  spaceId: "hwb",
  coords: [null, 64, 36],
  alpha: null,
});
const colors: namespace.Coordinates = d
  .clone()
  .toGamut({ method: "css" }).coords;
// @ts-expect-error CSS strings are outside this API
new namespace.default("#abc");
// @ts-expect-error unknown space
d.to("bgr");
