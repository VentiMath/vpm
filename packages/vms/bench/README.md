# Independent vms benchmarks

Recorded December 6, 2026 on Apple M1 Pro, Node 24.22.1 and Bun 1.4.4.
Each worker loads and times one implementation. Four alternating process pairs,
two upstream/upstream control pairs, matched iteration counts, twelve timing
samples, warmup, result validation outside timing and source hashes are recorded.
No application throughput, cold-start or memory improvement is inferred.

```sh
OUTPUT=packages/vms/bench/node24-process.json node packages/vms/bench/process.cjs
OUTPUT=packages/vms/bench/bun-process.json bun packages/vms/bench/process.cjs
```

Nanoseconds per call: **upstream / VPM**. Percentages are the median paired change,
so they need not equal the ratio of the two independently summarized medians.

| Case | Node | Bun | Node / Bun evidence |
| --- | ---: | ---: | --- |
| compact parse | 127 / 90 (-29.6%) | 69 / 62 (-10.4%) | lower / lower |
| word parse | 111 / 86 (-22%) | 105 / 98 (-5.9%) | lower / unestablished |
| bare parse | 106 / 100 (-5.8%) | 71 / 68 (-4.6%) | lower / lower |
| millisecond format | 19 / 19 (+0%) | 40 / 40 (+1%) | unestablished / unestablished |
| short format | 21 / 26 (+22.7%) | 21 / 22 (+3.8%) | higher / unestablished |
| long format | 44 / 50 (+11.1%) | 26 / 26 (-4.4%) | unestablished / unestablished |

“Lower” or “higher” requires every paired process to agree beyond the largest
absolute control variation. Unestablished differences do not prove parity.

Parsing uses 32 values per case. Formatting uses positive compatible inputs;
negative rounding corrections are separately tested. The initial table-iterator
formatter allocated iteration/destructuring overhead; direct indexed unit
selection removed most of that cost while preserving rounding. Short Node
formatting still costs about 5 ns more. No broad formatting speedup is claimed.

Raw records: [Node](node24-process.json), [Bun](bun-process.json).
