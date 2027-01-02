# vbun-types compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vbun-types` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is bun-types@1.5.0 (1323566 bytes). The VPM declaration is 5701 bytes.

Each copy also checks [piped child processes, delays and collection](../test/process.test.mts).

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 121 | 103 | -14.7% | 9.9% | shorter
Strict library checking | 297 | 287 | -5.7% | 31.8% | inconclusive

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
