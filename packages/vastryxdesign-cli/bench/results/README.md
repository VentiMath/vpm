# Astryx CLI measurements

Median milliseconds per fresh process on one machine. Each column shows
Astryx 0.7.36 followed by vastryxdesign-cli 0.7.36.

| Command | Node 24.22.1 | Bun 1.5.0 |
| --- | ---: | ---: |
| Read Button | 265 → 66 | 126 → 33 |
| Read token reference | 336 → 59 | 161 → 31 |
| Inspect dashboard outline | 499 → 62 | 291 → 31 |
| Apply four rules to a two-file example | 367 → 64 | 247 → 35 |
| Write a table page | 438 → 111 | 262 → 56 |
| Build a Neutral-based theme | 871 → 263 | 492 → 168 |

Each sample includes process startup, the command, any file writes, JSON
serialization and stdout collection. Filesystem caches are warm. Each command
runs once on each side to warm up, followed by eight alternating comparison
pairs and four interleaved upstream self-comparisons. Each observed comparison
improved by more than the largest self-comparison difference for that case.

Project resets and result checks are outside the timer. Reads compare the result
type and data. Migrations compare the affected JSX attributes and expressions,
file count and CSS, allowing printer differences. The write checks compare the
full emitted TSX and the theme's CSS layers and counts. The migration sample
includes the cost of running the upstream upgrade command with its larger rule
set. These timings describe small project commands and cannot predict whole-app
migration or build time.

[Node observations](node.json) · [Bun observations](bun.json)

From the repository root install the [comparison fixture](../../../../scripts/astryx-cli-conformance)
then run `node packages/vastryxdesign-cli/bench/compare.cjs` and the same file with Bun.
