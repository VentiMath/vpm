# vsmtp-server-types compiler measurements

Run `node scripts/build-types-conformance/measure.cjs vsmtp-server-types` after [installing the fixture](../../../scripts/build-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is @types/smtp-server@3.5.13 (14846 bytes). The VPM declaration is 1437 bytes.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 95 | 94 | -0.7% | 2.0% | inconclusive
Strict library checking | 255 | 251 | -1.4% | 2.0% | inconclusive

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
