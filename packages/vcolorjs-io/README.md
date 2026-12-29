# vcolorjs-io

Structured color values for Sass Embedded. The target is the subset of Color.js 0.7.1 used by the compiler's JavaScript color callbacks. No runtime dependencies.

```js
import Color from "vcolorjs-io";

const ink = new Color({ spaceId: "p3", coords: [1, 0, 0] });
const screen = ink.to("srgb").toGamut({ method: "css" });
const text = screen.toString({ inGamut: false });
```

The input is a color space, three numeric or missing (`null`) channels and an optional alpha. Use normalized sRGB coordinates. Sass scales legacy 0–255 RGB values itself. Supported spaces include sRGB, Display P3, their linear variants, A98 RGB, ProPhoto RGB, Rec. 2020, XYZ D50 and D65, HSL, HWB, Lab, LCH, OKLab and OKLCH.

`to` and `mix` return new colors. `toGamut` mutates the receiver, retaining its original space. Choose channel clipping or the CSS local MINDE method. For an unchanged input use `clone()` first. Mixing supports the four hue directions and explicit missing values.

A neutral Lab gray can acquire a tiny numerical difference between RGB channels. For automatically computed HSL and HWB hues, RGB spreads below 1e-14 yield a missing hue. This avoids inventing a hue from rounding noise. An explicitly supplied hue survives a same-space conversion.

This implementation takes structured objects. Free-form CSS parsing, named colors, a plugin registry, alternate serialization formats and general-purpose color analysis are outside scope. CSS output targets Sass diagnostics.

The conversion math uses [CSS Color 4](https://www.w3.org/TR/css-color-4/), including its primary chromaticities, white points and OKLab coefficients.

[Caller checks](../../scripts/sass-helpers-conformance#color-values) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
