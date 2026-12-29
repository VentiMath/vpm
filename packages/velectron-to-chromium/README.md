# velectron-to-chromium

Forward version data for Browserslist 4.28.1, matching the application’s electron-to-chromium 1.5.313 snapshot. No runtime dependencies.

```js
const versions = require("velectron-to-chromium/versions");
versions["41.0"]; // "146"
```

The root also exports `versions`. Keys are strings in major.minor form. Keep the string intact to distinguish `37.10` from `37.1`. Browserslist handles patch normalization, ranges and errors. Missing version lines read as `undefined`.

The generator reduces 1,730 build records to the 238 lines the caller enumerates. Earlier lines keep their positions even when later builds change their Chromium major. This preserves unusual cases such as the unsupported build that contributes the only entry for Electron 2.1. The package omits patch tables, reverse lookups and general conversion functions.

See [generation and checks](../../scripts/browserslist-conformance#electron-to-chromium), [measurements](bench/results), [provenance](PROVENANCE.json) and [data license](ELECTRON-TO-CHROMIUM-LICENSE.txt).
