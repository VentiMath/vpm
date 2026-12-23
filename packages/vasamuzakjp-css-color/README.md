# vasamuzakjp-css-color

Independent CSS color and style resolution for the site’s jsdom tests. VentiMath uses jsdom 27.4.0 and cssstyle 5.3.7. This package targets the color API in `@asamuzakjp/css-color` 8.1.0 and preserves the specified-value formatting and utility entry points cssstyle uses with 4.1.2.

```js
import { resolve, resolveGradient, utils } from "vasamuzakjp-css-color"
const options = { format: "specifiedValue" }
resolve("#1976d2", options) // "rgb(25, 118, 210)"
resolveGradient("linear-gradient(90deg, #fff, transparent)", options)
utils.splitValue("1px solid rgb(25, 118, 210)")
```

### Covered paths

- Named colors, hexadecimal alpha, RGB, HSL, HWB, Lab and LCH families, predefined color spaces, relative channels, two-color mixes, simple contrast and light or dark selection.
- Stylesheet declarations retain currentColor in a mix until the caller supplies the context. Unresolvable specified colors return an empty string. Default invalid colors use the transparent fallback from the application’s version. UI values such as system colors depend on the host.
- The top-level `resolveGradient` and `utils.resolveGradient` are the same function. Linear, radial, conic and repeating gradients support common directions, color stops and hints. The list splitter preserves nested calls and quoted URLs.
- `cssCalc` uses the VPM evaluator and preserves the signs of unresolved terms. Both controls change the final subtraction in `calc(2vh - 1em - 1px)` to addition. The contract checks that VPM keeps both subtractions.
- The resolver holds up to 512 short color, gradient, calculation and shorthand results. Context-sensitive lookups bypass this cache. Each shorthand call receives a separate array. Expansion of custom properties is bounded by active depth, visits and cumulative text length. It detects cycles and can use a fallback.

### Boundaries

The scope is the style stack exercised by the site. Full CSS validation, cascade and layout, arbitrary relative-color expressions, custom profiles, advanced gradient grammar and every serialization convention from 8.x are outside the contract. Numeric spellings can differ across majors. The package uses the current six-significant-digit rendering of resolved container units in specified calculations.

The implementation depends exclusively on VPM CSS packages. The two controls are isolated test fixtures. The benchmark uses 8.1.0, with repeated strings and a separate rotation through 16,384 hexadecimal values. It measures resolver calls only.

[Caller checks](../../scripts/testing-library-conformance#css-style-resolution) · [Node and Bun benchmarks](bench/results)
