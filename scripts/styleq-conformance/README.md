# Style composition checks

Run the pinned reference in isolation from VPM runtime dependencies.

```sh
npm --prefix scripts/styleq-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/styleq-conformance/check.cjs
bun scripts/styleq-conformance/check.cjs
node --test packages/vstyleq/test/*.test.cjs
bun test packages/vstyleq/test/*.test.cjs
node scripts/styleq-conformance/archives.cjs
```

The deterministic generator runs 4,000 combinations in each of four modes
(default, cache disabled, mixing disabled, transform). It compares all three
return values and inline property order against styleq 0.2.1. The package
tests separately check mutable inputs, inherited keys, literal prototype
names, deeply nested arrays and cycles. The archive check verifies both
module formats and both TypeScript resolution modes on clean offline installs.

[Benchmark results](../../packages/vstyleq/bench/results/README.md) cover
a nested six-rule layout with a caller override modeled on Astryx 0.7.36,
repeated layout rules, a conditional button and a dynamic class/variable pair.
The nested case took 448 ns against 352 ns on Node and 300 ns against 393 ns
on Bun. This measures the merge alone. The [StyleX checks](../stylex-conformance)
measure rendering with the published components.
The same input objects are reused where specified. The upstream static cache
can reuse previous results while VPM reads the current properties.

```sh
D=packages/vstyleq/bench
OUTPUT=$D/results/node-isolated.json node $D/compare.cjs
OUTPUT=$D/results/bun-isolated.json bun $D/compare.cjs
node scripts/render-bench-report.cjs packages/vstyleq results compare.cjs
```
