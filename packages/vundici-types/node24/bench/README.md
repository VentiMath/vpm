# vundici-types compiler measurements

Run `node scripts/node24-types-conformance/measure.cjs vundici-types` after [installing the fixture](../../../../scripts/node24-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.mts) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is undici-types@7.24.6 (113808 bytes). The VPM declaration is 6340 bytes.

The same Node 24.19.5 declarations load a different web type provider in each trial. The no-DOM consumer exercises fetch, HTTP and worker messages.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 76 | 73 | -4.8% | 7.4% | inconclusive
Strict library checking | 118 | 115 | -1.9% | 2.2% | inconclusive

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
