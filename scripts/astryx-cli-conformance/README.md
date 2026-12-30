# Astryx reference and packaging checks

From the workspace root run the following with Node 24 and Bun 1.5.0.

~~scripts/astryx-cli-conformanceh
npm ci --prefix scripts/astryx-cli-conformance --ignore-scripts --no-audit --no-fund
node scripts/astryx-cli-conformance/cli-contract.cjs
bun scripts/astryx-cli-conformance/cli-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vastryxdesign-cli scripts/astryx-cli-conformance/cli-contract.cjs
~~~

The fixture pins Astryx CLI, Core and the neutral theme at 0.7.36. These upstream
packages are comparison and data inputs only. The contract verifies all 1,139
records, compares 11 JSON reads with the installed command, and checks the
independent ranking, command help and error handling separately. On different filesystems, upstream can order same-title templates differently
and choose different adjacent color guides. Compare every template by ID and
validate the navigation destinations independently of the page content.

`node scripts/astryx-cli-conformance/catalog.cjs` regenerates the raw data in
memory and checks its hashes. Pass `--write` to refresh the Brotli JSON files.
Review hash changes in `catalog-sha256.json` and update package provenance
before committing a new catalog. The generator reads public documentation
commands, public component re-exports and layout skeletons. It discards
upstream CLI implementation and complete template source. No app checkout
is required. See the [license notice](../../packages/vastryxdesign-cli/NOTICE.md).

For an unpublished candidate use `scripts/pack-app-release.cjs` with family
`vastryxdesign-cli` and tag `vastryxdesign-cli-0.7.36`, then run
`scripts/check-app-release.cjs` against the resulting directory. Public URL
verification is a separate step after publication.
