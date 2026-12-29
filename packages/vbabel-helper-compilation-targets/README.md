# vbabel-helper-compilation-targets

Select JavaScript engine targets and transforms for a build. This package follows the public Babel 8.1.5 compilation-targets helper for the cases below.

```js
import getTargets, { isRequired } from "vbabel-helper-compilation-targets";

const targets = getTargets(
  { browsers: [">0.2%", "not dead", "not op_mini all"] },
  { ignoreBrowserslistConfig: true },
);
isRequired("transform-optional-chaining", targets); // false
```

## Scope

- Read the project environment, accept explicit browser queries or runtime versions, collapse mobile aliases to minimum versions, and apply ES module floors. Explicit runtime targets override the selected minimums. Use [vbrowserslist](../vbrowserslist) for the supported query language.
- Use `isRequired` and `filterItems` for transform selection with include, exclude, syntax and default rules. Supply normalized targets from `getTargets` to these helpers.
- Use `prettifyTargets` and `getInclusionReasons` for reporting. When a transform has no Safari support entry, Babel 8.1.5 can throw while formatting the preview label. VPM returns `{ safari: "tp" }` in that case and keeps the required transform.
- Cache up to 64 explicit query results and return fresh objects. Configuration discovery runs on every call that needs it. Numeric versions and prereleases use [vsemver](../vsemver). Invalid settings throw. Diagnostic text, typo suggestions and warnings about decimal version numbers are outside scope. Pass a string for a minor version such as `"10.10"`.

The [data generator](../../scripts/browserslist-conformance/targets-data.cjs) groups identical support thresholds from `@babel/compat-data` 8.1.7. The [Babel MIT notice](BABEL-LICENSE.txt) accompanies those data. No upstream compiler code is bundled.

See [caller checks](../../scripts/browserslist-conformance#babel-compilation-targets) and [isolated measurements](bench/results).
