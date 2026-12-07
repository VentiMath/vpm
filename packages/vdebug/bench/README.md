# Independent vdebug benchmarks

Recorded December 6, 2026 on Apple M1 Pro, Node 24.22.1 and Bun 1.4.4.
Each worker loads and times one implementation. Four alternating process pairs,
two upstream/upstream control pairs, matched iteration counts, twelve timing
samples, warmup, result validation outside timing and source hashes are recorded.
No application throughput, cold-start or memory improvement is inferred.

```sh
OUTPUT=packages/vdebug/bench/node24-process.json node packages/vdebug/bench/process.cjs
OUTPUT=packages/vdebug/bench/bun-process.json bun packages/vdebug/bench/process.cjs
```

Nanoseconds per call: **upstream / VPM**. Percentages are the median paired change,
so they need not equal the ratio of the two independently summarized medians.

| Case | Node | Bun | Node / Bun evidence |
| --- | ---: | ---: | --- |
| prefix wildcard | 44 / 23 (-47.3%) | 29 / 11 (-60%) | lower / lower |
| middle wildcard | 70 / 39 (-44.6%) | 54 / 33 (-39.7%) | lower / lower |
| excluded namespace | 82 / 26 (-68.1%) | 47 / 23 (-50.6%) | lower / lower |
| repeated-prefix failure | 3267 / 402 (-87.7%) | 1840 / 59 (-96.8%) | lower / lower |
| cached disabled call | 7 / 6 (-14.5%) | 5 / 4 (-13.4%) | unestablished / lower |
| enabled call without I/O | 340 / 221 (-36.1%) | 189 / 124 (-35.4%) | lower / lower |
| configure ten patterns | 1363 / 2458 (+72.8%) | 708 / 2574 (+264.3%) | higher / higher |

“Lower” or “higher” requires every paired process to agree beyond the largest
absolute control variation. Unestablished differences do not prove parity.

The enabled-call case excludes terminal formatting and I/O. Matching retains the
previously VPM-authored compiler; this rewrite replaces logger state, formatter
dispatch and adapters. Enabled calls are about 35–36% lower in the measured core
case. Ten-pattern configuration remains 73% higher on Node and 264% on Bun:
compiling literal match functions and immutable snapshots costs more than the
upstream string lists. This is a setup tradeoff, not a throughput improvement.
A tiny disabled-call improvement on Bun should not be generalized to applications.

Raw records: [Node](node24-process.json), [Bun](bun-process.json).
