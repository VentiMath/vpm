# Browserslist conformance

The `current` fixture targets Browserslist 4.30.0 and current data. Keep the application’s Browserslist 4.28.1 graph here as a migration control. Run both `npm ci --ignore-scripts` and `npm --prefix current ci --ignore-scripts` in this directory. The checks load an unchanged copy of the caller with the candidate package under the expected dependency name and compare it with a separate upstream graph. Within each comparison, both callers use the same browser data. Use the current fixture for package versions, generation and benchmarks. The app fixture checks upgrades separately so an older lockfile does not set the implementation target. Result caching is disabled so date probes and queries actually run.

Production uses `>0.2%`, `not dead` and `not op_mini all`. Development uses the last Chrome and Firefox versions and the last three Safari versions. Each check includes both sets. The benchmark measures these queries in initialized processes. Loading the module and reading files from disk are outside the timed regions.

## Node releases

Run `node node-data.cjs` to regenerate the [two JSON tables](../../packages/vnode-releases) from MIT-licensed release facts when updating the snapshot. The generator skips prereleases as Browserslist 4.30.0 does. It validates numeric ordering, duplicate stable versions, calendar dates and support intervals. The 4.28.1 caller must see the same stable versions with VPM as the current caller sees upstream. Run `node node.cjs` and `bun node.cjs` to compare all version and window fields used by the caller, every exact release and prefix, unknown versions and the millisecond before, at and after each start and end date.

The [benchmark](../../packages/vnode-releases/bench/results) also decodes the two in-memory JSON strings and collects version strings as a separate workload. That case isolates data preparation from subsequent target selection.

## Electron to Chromium

Run `node electron-data.cjs` to build the [forward lookup](../../packages/velectron-to-chromium) from the current fixture’s ISC-licensed full build history. The last build for each minor line determines the Chromium major. Taking the maximum would give the wrong result for Electron 1.4. Excluding every prerelease would lose 2.1.

Run `node electron.cjs` and `bun electron.cjs` to compare the ordered table against the separate upstream short map, then exercise Browserslist with the Electron map alone and with both VPM tables together. Checks include application queries, every minor line, every stable patch, ranges, mixed targets and unknown versions. The [benchmark](../../packages/velectron-to-chromium/bench/results) measures the two browser queries and two Electron selectors.

## Baseline browser mapping

Run `node baseline-data.cjs` to regenerate the [thresholds](../../packages/vbaseline-browser-mapping) from the current fixture's public timeline. Each browser keeps only entries where its version, release date or engine changed. Run `node baseline.cjs` and `bun baseline.cjs` for 12 year-end selections, every threshold and the millisecond immediately before it, and real Browserslist queries. The test computes each activation date by adding 30 months to a milestone. The runtime searches in the other direction.

For the date-boundary regression, run `TZ=UTC node --test ../../packages/vbaseline-browser-mapping/test/baseline.test.cjs` and repeat with `TZ=America/Los_Angeles`. The [measurements](../../packages/vbaseline-browser-mapping/bench/results) separate minimum version selection from complete browser queries.

## Can I Use Lite

Run `node usage-data.cjs` to regenerate [global data and decoder dictionaries](../../packages/vcaniuse-lite) from the current fixture. The package stores one offset per browser and omits leading and trailing empty slots on disk. The runtime restores those slots before Browserslist selects versions.

Run `node usage.cjs` and `bun usage.cjs`. Both check the 19 browser tables and feed the decoders 584 feature records and 240 region records from the fixture. The four VPM data packages run together in Browserslist for production and development, with separate cases for previews, release dates, coverage and Baseline. Country and feature queries fail explicitly when the optional files are absent. The [benchmark](../../packages/vcaniuse-lite/bench/results) keeps the other dependencies fixed and measures the global selection work.

## Browserslist

Run `node list.cjs` and `bun list.cjs` with the current fixture installed. These exercise [vbrowserslist](../../packages/vbrowserslist) with both project environments, 348 query and option combinations, global coverage, and the Node release list. Both application arrays must match in order. One additional ordering rule places Safari TP after an integer version, with the same selected set. The [benchmark](../../packages/vbrowserslist/bench/results) disables result caches on both sides. It measures repeated selections with loaded data, excluding installation, filesystem discovery and full builds.

## Babel compilation targets

Install the pinned `targets` fixture with `npm --prefix targets ci --ignore-scripts`. Run `node targets-data.cjs` after changing its data version. The generator reads the JSON files independently of module loading order. In Bun, a JSON import through an ES module can add an enumerable `default` key to a later require. The check counts exactly 49 transforms.

Run `node targets.cjs` and `bun targets.cjs`. Each exercises [vbabel-helper-compilation-targets](../../packages/vbabel-helper-compilation-targets) on 37 input sets and checks 1,813 transform decisions. Two explanations for Safari TP preserve the preview label where the reference formatter throws. The project fixture covers automatic discovery, explicit configuration, environment changes and same-path edits. The [measurements](../../packages/vbabel-helper-compilation-targets/bench/results) cover warm explicit queries, transform selection and explanation formatting. They exclude file discovery and compilation.
