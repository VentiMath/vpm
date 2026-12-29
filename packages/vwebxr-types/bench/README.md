# vwebxr-types compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vwebxr-types` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is @types/webxr@0.5.24 (43006 bytes). The VPM declaration is 6321 bytes.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 115 | 116 | 0.7% | 2.0% | inconclusive
Strict library checking | 583 | 533 | -8.0% | 2.0% | shorter

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
