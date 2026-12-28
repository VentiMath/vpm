# vbabel-helper-plugin-utils

Declare Babel 7 plugin and preset factories. This independent implementation
targets @babel/helper-plugin-utils 7.29.17 and exercises the 7.28.6 and
7.29.7 versions in the application lockfile.

~~~js
import { declare } from "vbabel-helper-plugin-utils";

export default declare((api, options) => {
  api.assertVersion(7);
  return { name: options.name ?? "example", visitor: {} };
});
~~~

declarePreset uses the same factory contract. A complete host API passes
through unchanged. With a partial API the helper creates a separate object
that keeps the original prototype and property descriptors. The three
reference versions lose inherited methods and hidden fields in the partial
host fixture.

Fallbacks supply empty targets, unknown assumptions and a no-op external
dependency registration. A missing version assertion raises an error with
the Babel error code, range and version. The helper makes no independent
semver decision. Diagnostic wording differs from upstream.

[Plugin and preset checks](../../scripts/babel-plugin-utils-conformance) ·
[Factory benchmarks](bench/results)

### Performance

In the recorded TypeScript preset case Babel supplied an API with 41 own
properties and no assumption method. Creating the compatibility object and
running the preset took 31.5% less time on Node and 45% more on Bun
(5.13 vs 3.50 microseconds on Bun). The helper inspects each field to
preserve accessors and non-enumerable state. The remaining plugin cases
showed no consistent difference beyond the control spread. These are
factory calls, separate from application build timings.
