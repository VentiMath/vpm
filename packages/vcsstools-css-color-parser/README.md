# vcsstools-css-color-parser

Parses a CSS component value into color channels, alpha and syntax flags. The target is `@csstools/css-color-parser` 4.2.8. VentiMath’s jsdom dependencies install 4.0.2. Both reference versions run against the same cases.

```js
import { tokenize } from "vcsstools-css-tokenizer"
import { parseComponentValue } from "vcsstools-css-parser-algorithms"
import { color, serializeRGB } from "vcsstools-css-color-parser"

const chip = color(parseComponentValue(tokenize({ css: "#1976d2" })))
if (chip) console.log(String(serializeRGB(chip))) // rgb(25, 118, 210)
```

This independent implementation uses VPM’s tokenizer, component parser, math evaluator and color helpers. It reads CSS names, hex, RGB, HSL, HWB, Lab and LCH families, predefined RGB and XYZ spaces, relative channels, color mixing and simple contrast colors. The [CSS Color 4](https://www.w3.org/TR/css-color-4/) and [CSS Color 5](https://www.w3.org/TR/css-color-5/) definitions guide conversion and interpolation.

Formatting preserves numeric channels and the original component tree. The 4.2.8 control can rewrite OKLab channel numbers to strings in `computedValue`. A frozen input must survive all four VPM serializers. Neutral OKLCH output uses zero for powerless hue so the result remains valid CSS. RGB and P3 serializers support gamut mapping and clipping. The `/channels` subpath shares conversion logic with the style resolver.

Unresolved context such as currentColor, custom profiles and arbitrary substitutions belongs to the caller. The parser returns false for unsupported syntax and bounds recursive color evaluation at 64 levels. Advanced missing-component interpolation, arbitrary deferred expressions and exact last-digit formatting across every gamut are outside the verified scope.

Benchmarks isolate parsing of pre-tokenized values. They exclude tokenization and DOM style work.

[Caller checks](../../scripts/testing-library-conformance#css-color-parsing) · [Node and Bun benchmarks](bench/results)
