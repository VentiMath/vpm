"use strict";
// A leading alternative extends a CSS Tree production. Keep its native
// color, size and vendor rules in place for existing declarations.
const properties = {
  "flex-shrink": "<number [0,∞]>",
  "flex-grow": "<number [0,∞]>",
  "line-height": "normal | <number [0,∞]> | <length-percentage [0,∞]>",
  "row-gap": "normal | <length-percentage [0,∞]>",
  "column-gap": "normal | <length-percentage [0,∞]>",
  display: "| math | grid-lanes | inline-grid-lanes | <display-outside> math",
  "text-align": "| justify-all",
  "border-color": "| [ <color> | <v-stripes> ]{1,4}",
};
const types = {
  "grid-line":
    "auto | <custom-ident> | [ <integer [-∞,-1]> | <integer [1,∞]> ] && <custom-ident>? | span && [ <integer [1,∞]> || <custom-ident> ]",
  "line-width": "thin | medium | thick | <length [0,∞]>",
  "v-stripes": "stripes( [ <color> && [ <flex> | <length-percentage> ]? ]# )",
  "v-size":
    "contain | calc-size( [ any | auto | min-content | max-content | fit-content | stretch | <length-percentage> ] , [ size | <length-percentage> ] )",
  "v-mix-stop": "<color> && <percentage [0,100]>?",
  "v-compat-color":
    "activeborder | activecaption | appworkspace | background | buttonhighlight | buttonshadow | captiontext | inactiveborder | inactivecaption | inactivecaptiontext | infobackground | infotext | menu | menutext | scrollbar | threeddarkshadow | threedface | threedhighlight | threedlightshadow | threedshadow | window | windowframe | windowtext",
};
for (const axis of ["width", "height", "inline-size", "block-size"]) {
  for (const prefix of ["", "min-", "max-"])
    properties[prefix + axis] = "| <v-size>";
}
for (const edge of [
  "top",
  "right",
  "bottom",
  "left",
  "inline-start",
  "inline-end",
  "block-start",
  "block-end",
]) {
  properties["border-" + edge + "-color"] = "| <v-stripes>";
}

const extraColors = [
  "contrast-color( <color> )",
  "alpha( from <color> / <alpha-value> )",
  "color-mix( [ <color-interpolation-method> , ]? <v-mix-stop># )",
  "<v-compat-color>",
];
// Relative components can borrow another channel, but only from their
// own color space. Hue slots can also take angles.
function relative(fn, channels, hue = -1, space = "") {
  const key = "v-channel-" + channels;
  if (!types[key])
    types[key] = [
      ...channels,
      "alpha",
      "none",
      "<number>",
      "<percentage>",
    ].join(" | ");
  const slot = "<" + key + ">";
  const components = [0, 1, 2].map((i) =>
    i === hue ? "[ " + slot + " | <angle> ]" : slot,
  );
  extraColors.push(
    fn +
      "( from <color> " +
      space +
      " " +
      components.join(" ") +
      " [ / " +
      slot +
      " ]? )",
  );
}
for (const fn of ["rgb", "rgba"]) relative(fn, "rgb");
for (const fn of ["hsl", "hsla"]) relative(fn, "hsl", 0);
relative("hwb", "hwb", 0);
for (const fn of ["lab", "oklab"]) relative(fn, "lab");
for (const fn of ["lch", "oklch"]) relative(fn, "lch", 2);
relative(
  "color",
  "rgb",
  -1,
  "[ srgb | srgb-linear | display-p3 | a98-rgb | prophoto-rgb | rec2020 ]",
);
relative("color", "xyz", -1, "[ xyz | xyz-d50 | xyz-d65 ]");
types.color = "| " + extraColors.join(" | ");
exports.next = { properties, types, atrules: {} };
