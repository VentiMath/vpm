# Browserslist conformance

The fixture pins the application's Browserslist 4.28.1 graph. Run `npm ci --ignore-scripts` in this directory. The checks load an unchanged copy of the caller with the candidate package under the expected dependency name and compare it with a separate upstream graph. Both use the same browser data. Result caching is disabled so date probes and queries actually run.

Production uses `>0.2%`, `not dead` and `not op_mini all`. Development uses the last Chrome and Firefox versions and the last three Safari versions. Each check includes both sets. The benchmark measures these queries in initialized processes. Loading the module and reading files from disk are outside the timed regions.

## Node releases

Run `node node-data.cjs` to regenerate the [two JSON tables](../../packages/vnode-releases) from MIT-licensed release facts when updating the snapshot. The generator validates numeric ordering, duplicate versions, calendar dates and support intervals. Run `node node.cjs` and `bun node.cjs` to compare all version and window fields used by the caller, every exact release and prefix, unknown versions and the millisecond before, at and after each start and end date.

The [benchmark](../../packages/vnode-releases/bench/results) also decodes the two in-memory JSON strings and collects version strings as a separate workload. That case isolates data preparation from subsequent target selection.
