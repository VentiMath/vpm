# vbun-types compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vbun-types` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is bun-types@1.5.0 (1323566 bytes). The VPM declaration is 5008 bytes.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 119 | 106 | -12.4% | 4.9% | shorter
Strict library checking | 319 | 284 | -9.6% | 3.0% | shorter

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
