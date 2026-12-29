# vcsstype compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vcsstype` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declaration file changes. The reference is csstype@3.2.4 (961799 bytes). The VPM declaration is 16538 bytes.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 267 | 141 | -47.0% | 3.1% | shorter
Strict library checking | 498 | 331 | -34.0% | 3.1% | shorter

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
