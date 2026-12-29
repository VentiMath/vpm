# vreact-types compiler measurements

Run `node scripts/react-types-conformance/measure.cjs vreact-types` after [installing the fixture](../../../scripts/react-types-conformance).

TypeScript 7.1.0-beta checked twelve copies of the same [consumer](../test/consumer.tsx) using bundler resolution. Each measurement starts a new compiler process. Only the selected declarations change. The reference is @types/react@19.3.4 (184481 bytes). The VPM declaration is 42720 bytes.

Sizes sum the entry files used by this consumer. Both sides use vcsstype. The all-npm comparison runs separately from timing.

Mode | Reference ms | VPM ms | Paired change | Control spread | Wall time
--- | ---: | ---: | ---: | ---: | ---
Skip library checking | 164 | 152 | -6.5% | 2.0% | inconclusive
Strict library checking | 330 | 237 | -28.4% | 7.1% | shorter

The times are medians of four comparisons in balanced order after warmup. The percentage is the median paired change. Two same-package pairs estimate noise with a 2% floor. A direction requires all four comparisons to clear that spread. [Samples](samples.json) include compiler diagnostics. These times include process startup and say nothing about browser runtime or the duration of a full build.
