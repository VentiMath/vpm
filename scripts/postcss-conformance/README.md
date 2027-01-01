# PostCSS in Vite

The fixture pins Vite 8.4.6 and PostCSS 8.5.35, the versions resolved by
the site. Both are test dependencies.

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
from two isolated dependency trees. It verifies that the import and URL
plugins actually execute, compares CSS and checks emitted asset names.
Cases include nested imports, repeated imports, layers, media conditions,
a fragment reference, a data URL and image-set. The development server
also processes public and imported assets under a non-root base. The test
checks the returned CSS, source maps and actual plugin invocations. Run
the archive check to repeat both modes from fresh and locked installs.

## Application comparison

The optional comparison reads committed CSS under src from a local checkout.
It does not run the application or include its source in this repository.

```sh
node scripts/postcss-conformance/compare-checkout.cjs /path/to/checkout FULL_COMMIT
bun scripts/postcss-conformance/compare-checkout.cjs /path/to/checkout FULL_COMMIT
```

At the recorded [caller revision](../../packages/vpostcss/PROVENANCE.json),
Node and Bun compared all 64 source stylesheets (268,520 bytes), including
5,401 declarations and four URL values. Rewritten CSS, declaration spans
and map data matched. Two pages exercised Vite's URL pass in a separate
development server check.

In a local site trial, the app's unused PostCSS 8.5.3 peer entry was
removed. Vite resolved the packed vpostcss under its existing PostCSS
import and used the published vsource-map-js from the Tailwind build.
Type checking passed and all 975 production files matched by SHA-256.
Root lock entries fell from 739 to 738. The site no longer needs the
picocolors override. The dependency check should require vpicocolors
only on the Functions side, which still uses it.

The [isolated benchmarks](../../packages/vpostcss/bench/results) time CSS
parsing and printing, URL rewrites with four and 96 assets and a 16-asset
rewrite with a source map. The comparison baseline is PostCSS 8.5.35.
These measurements cannot predict total application build time.
