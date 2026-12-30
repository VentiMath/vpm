# CLI startup and lookup

Each observation includes a fresh runtime, executable loading, reference lookup,
JSON serialization and stdout collection. The local files are warm. The runner
parses and compares the returned result type and data outside the timed region.
The package identifiers and output formatting differ.

| Read | Node 24.22.1 Astryx → VPM | Bun 1.5.0 Astryx → VPM |
| --- | ---: | ---: |
| Button component | 341 → 71 ms | 236 → 34 ms |
| Token reference | 408 → 59 ms | 245 → 32 ms |
| Dashboard skeleton | 483 → 62 ms | 404 → 27 ms |

These are medians for eight paired runs per command, alternating order, after a
warmup on each side. Four interleaved pairs run upstream against itself. The CLI
serves a fixed English catalog. These results describe the three equivalent
read operations only. They exclude installation, search, project editing and builds.

[Node observations](node.json) · [Bun observations](bun.json)

From the repository root install the [comparison fixture](../../../../scripts/astryx-cli-conformance)
then run `node packages/vastryxdesign-cli/bench/compare.cjs` and the same file with Bun.
