# vcsstools-color-helpers

Independent color conversion helpers for the CSS color parser used in jsdom’s style stack. Targets `@csstools/color-helpers` 6.1.3 and checks the application’s 6.0.2. The 148 named colors come from `vcss-color-keywords`.

```js
import { namedColors, sRGB_to_XYZ_D50, XYZ_D50_to_OKLCH, contrast_ratio_wcag_2_1 } from "vcsstools-color-helpers"
const rgb = namedColors.rebeccapurple.map(channel => channel / 255)
const oklch = XYZ_D50_to_OKLCH(sRGB_to_XYZ_D50(rgb))
const onWhite = contrast_ratio_wcag_2_1(rgb, [1, 1, 1])
```

Each conversion takes a numeric triple. CSS names use 8-bit channels. RGB conversions and WCAG contrast take normalized channels. HSL and HWB use degrees and percentages. Lab and LCH use lightness on a 0–100 scale, OKLab and OKLCH on a 0–1 scale. The caller handles CSS syntax, alpha and compositing.

The runtime derives conversion matrices from primary chromaticities and the D50 and D65 reference whites. It covers sRGB, Display P3, A98 RGB, ProPhoto RGB, Rec. 2020, HSL, HWB, Lab, LCH, OKLab and OKLCH. See [CSS Color 4](https://www.w3.org/TR/css-color-4/) and [WCAG relative luminance](https://www.w3.org/TR/WCAG21/#dfn-relative-luminance).

Both mapping operations start with OKLCH and take forward and reverse callbacks. `mapGamut` searches chroma with a perceptual difference threshold. It leaves the original palette entry intact even if the search needs multiple attempts. `mapGamutRayTrace` uses linear RGB and follows 6.1.3 in retaining an in-gamut color. Version 6.0.2 can move it to the gamut boundary. For zero chroma, converting an undefined hue back to Cartesian coordinates produces a neutral color. Both controls can produce NaNs there.

The benchmarks measure individual calls with a warm runtime. The fixed and rotating sRGB inputs are recorded separately. Browser layout, stylesheet parsing and startup are outside these measurements.

On Node, contrast took 65% less time and P3 to sRGB took 7% more. On Bun, D50 to OKLCH took 25% more time and HSL to D50 took 19% more. The Bun sRGB to D50 medians were 54 ns versus 14 ns for a constant input and 59 ns versus 64 ns for a rotating palette. Neither sRGB comparison established a direction above the control variation.

[Caller checks](../../scripts/testing-library-conformance#css-color-conversions) · [Node and Bun benchmarks](bench/results)
