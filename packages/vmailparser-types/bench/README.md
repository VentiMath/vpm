# vmailparser-types compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vmailparser-types` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is @types/mailparser@3.9.0 (10300 bytes). The VPM declaration is 990 bytes.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 99 | 97 | -1.8% | 2.1% | inconclusive
Strict library checking | 260 | 259 | -0.8% | 2.0% | inconclusive

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
