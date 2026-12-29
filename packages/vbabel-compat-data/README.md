# vbabel-compat-data

Browser and runtime thresholds for Babel's compilation target selector. The package targets @babel/compat-data 7.29.0. Its two data entry points are the ones used by @babel/helper-compilation-targets 7.28.6.

```js
const plugins = require("vbabel-compat-data/plugins");
const modules = require("vbabel-compat-data/native-modules");
plugins["transform-optional-chaining"].chrome; // "91"
modules["es6.module"].node; // "13.2.0"
```

The root also exports `plugins` and `nativeModules`. The generator stores repeated thresholds once and builds separate objects for the 63 plugin names. Order, historical names and dotted versions are preserved. The other upstream subpaths for polyfills, overlapping plugins and bug fixes are outside this caller's scope.

[Generation and tests](../../scripts/babel-types-conformance#compat) · [Measurements](bench/results) · [Provenance](PROVENANCE.json) · [Data license](BABEL-LICENSE.txt)
