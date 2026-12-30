# Astryx reference and packaging checks

From the workspace root run the following with Node 24 and Bun 1.5.0.

```sh
npm ci --prefix scripts/astryx-cli-conformance --ignore-scripts --no-audit --no-fund
node scripts/astryx-cli-conformance/cli-contract.cjs
bun scripts/astryx-cli-conformance/cli-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vastryxdesign-cli scripts/astryx-cli-conformance/cli-contract.cjs
```

The fixture pins Astryx CLI, Core and the Neutral theme at 0.7.36. The test project also uses Core and Neutral for the theme build. The contract verifies all 1,139
records, compares 11 JSON reads with the installed command, and checks the
independent ranking, command help and error handling separately.
On different filesystems, upstream can order same-title templates differently
and choose different adjacent color guides. Compare every template by ID and
validate the navigation destinations independently of the page content.

`node scripts/astryx-cli-conformance/catalog.cjs` regenerates the raw data in
memory and checks its hashes. Pass `--write` to refresh the Brotli JSON files.
Review hash changes in `catalog-sha256.json` and update package provenance
before committing a new catalog. The generator reads public documentation
commands, public component re-exports and layout skeletons. It discards
upstream CLI implementation and complete template source. No app checkout
is required.

The separate `recipes.cjs` capture runs the public template commands for all
809 example IDs. Pass `--write` to rebuild recipes.br. The comparison contract
checks its uncompressed SHA-256, parses every example and compares a table
page and button block with upstream. See the [license notice](../../packages/vastryxdesign-cli/NOTICE.md).

The write contract runs in a disposable project. It compares the four
applicable migrations, template contents, compiled theme values and CSS
layers with the pinned reference. It also exercises the stale-output check,
Neutral registration, and refusal to execute the input module. Package tests
cover symlinks, write conflicts and rollback after a late failure.

In a separate check on copies of application sources, the 0.1.2 upgrade and
the VPM rules changed the same nine files. Seven matched byte for byte. The
other two differed in the quotation marks on Avatar size props. A repeat run
and a check on the upgraded app both proposed zero edits.

For an unpublished candidate use `scripts/pack-app-release.cjs` with family
`vastryxdesign-cli` and tag `vastryxdesign-cli-0.7.36`, then run
`scripts/check-app-release.cjs` against the resulting directory. Public URL
verification is a separate step after publication.
