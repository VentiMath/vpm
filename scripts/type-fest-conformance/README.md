# Verifying vtype-fest

VentiMath revision `af20f832` imports only PartialDeep in 29 source files.
The application uses type-fest 4.40.0. In an isolated copy, the baseline
site typecheck passed, then passed again after changing just the module
names in those 29 files to vtype-fest. The compiler listed both declaration
files from the archive. The application and its dependency pins are unchanged.

For adoption, import the type directly from `vtype-fest`. Two existing imports
can retain `/source/partial-deep`. Avoid a global override for libraries such
as MSW that declare their own dependency on type-fest.

Run from the repository root with the workspace dependencies installed.

```sh
npm --prefix scripts/type-fest-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/type-fest-conformance/check.cjs
node packages/vtype-fest/bench/run.cjs
```

[Shared compiler examples](../../packages/vtype-fest/test/types.ts) check
both accepted and rejected updates against the app pin and the actual package
installed by npm and Bun. Each consumer runs in NodeNext ESM, NodeNext CJS and
Bundler modes, with exact optional properties on and off. Only the upstream
NodeNext ESM control requires an explicit file extension for the subpath.
The checks exclude ambient browser and Node declarations.

An independent control verifies two changes in 6.0.3. It no longer exports the
old subpath and descends into arrays by default. Neither change is assumed
safe for callers expecting complete replacement lists. The separate
[measurements](../../packages/vtype-fest/bench/README.md) compare against 4.40.0.

## Release checks

From the repository root, choose an empty output directory in `OUT` and
set `REF` to the source commit. The release uses the VPM name for both
the tag and the direct dependency. The last command downloads the four
public assets, compares them to the local files and tests URL installs.

```sh
node scripts/pack-app-release.cjs --family vtype-fest --ref "$REF" --tag vtype-fest-4.40.0 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
# After publication
node scripts/check-app-release.cjs "$OUT" --published
```
