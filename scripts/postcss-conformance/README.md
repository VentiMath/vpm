# PostCSS in Vite

Vite 6.4.1 uses PostCSS for CSS imports and asset URL rewrites. The
controls pin the application lockfile version 8.5.8 and a second version,
8.5.35. Both are test dependencies.

```sh
npm --prefix scripts/postcss-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vpostcss/test/*.test.cjs
bun test packages/vpostcss/test/*.test.cjs
node scripts/postcss-conformance/contract.cjs
bun scripts/postcss-conformance/contract.cjs
node scripts/postcss-conformance/vite.cjs
bun scripts/postcss-conformance/vite.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vpostcss scripts/postcss-conformance/contract.cjs
```

The contract checks declaration text, locations, CSS output and maps on
20 synthetic stylesheets, plus malformed inputs, warnings, mutations and
source map composition. The Vite check loads the same Vite distribution
from three isolated dependency trees. It verifies that the import and URL
plugins actually execute, compares CSS and checks emitted asset names.
Cases include nested imports, repeated imports, layers, media conditions,
a fragment reference, a data URL and image-set.

## Application comparison

The optional comparison reads committed CSS under src from a local checkout.
It does not run the application or include its source in this repository.

```sh
node scripts/postcss-conformance/compare-checkout.cjs /path/to/checkout FULL_COMMIT
bun scripts/postcss-conformance/compare-checkout.cjs /path/to/checkout FULL_COMMIT
```

Across the 50 stylesheets in the recorded [caller revision](../../packages/vpostcss/PROVENANCE.json),
both runtimes matched both controls on 3,992 declarations, including four
with URL values, rewritten CSS and source maps. The consumer build loads
PostCSS 8.5.8 despite an 8.5.3 peer entry. Only two sheets reached Vite's
URL pass in that production build. The import cases above therefore have
a separate fixture.

A local production comparison first removed an unused SVG plugin and
confirmed identical output. The next run redirected Vite’s PostCSS
resolution to the packed VPM build with its packed source map helper.
All three runs transformed 7,208 modules. Each of the 921 output files had
the same SHA-256 digest in all three runs. This is a consumer observation,
separate from the reproducible fixtures above.

The [isolated benchmarks](../../packages/vpostcss/bench/results) time CSS
parsing and printing, URL rewrites with four and 96 assets and a 16-asset
rewrite with a source map. The comparison baseline is PostCSS 8.5.8.
These measurements cannot predict total application build time.
