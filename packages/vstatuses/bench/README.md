# Independent vstatuses benchmarks

December 6, 2026; Apple M1 Pro, Node 24.22.1 and Bun 1.4.4. Four isolated
process pairs alternate order; two same-upstream process pairs measure control
variation. Workers load one implementation, validate outside timing, retain results
and use matched iteration counts with warmup and twelve samples. Source hashes,
raw samples and orders are retained. No application throughput or memory claim.

```sh
OUTPUT=packages/vstatuses/bench/node24-process.json node packages/vstatuses/bench/process.cjs
OUTPUT=packages/vstatuses/bench/bun-process.json bun packages/vstatuses/bench/process.cjs
```

Nanoseconds per call, **upstream / VPM**. Percent changes summarize paired ratios;
they need not equal the ratio of separately summarized medians.

| Case | Node | Bun | Evidence: Node / Bun |
| --- | ---: | ---: | --- |
| legacy numeric code | 19 / 26 (+55.7%) | 22 / 16 (-24.5%) | unestablished / unestablished |
| legacy numeric string | 26 / 44 (+95.6%) | 37 / 39 (+2.7%) | unestablished / unestablished |
| legacy reason phrase | 116 / 83 (-24.8%) | 82 / 73 (-12%) | lower / unestablished |
| current message table | 19 / 30 (+59.1%) | 10 / 22 (+132.5%) | unestablished / higher |
| isEmpty | 19 / 19 (+4%) | 10 / 12 (+15.1%) | unestablished / higher |
| isRedirect | 21 / 29 (+34.9%) | 11 / 12 (+9.7%) | unestablished / unestablished |
| isRetry | 21 / 22 (+9.3%) | 10 / 12 (+18.6%) | unestablished / higher |

Lower/higher requires all pairs to agree beyond control variation. Unestablished
does not establish parity; this run has substantial control spread in some cases.

Legacy function cases compare statuses 2.0.2; current table and predicate cases
compare statuses 3.0.0. Inputs and outputs are compatible in each case. Frozen,
prototype-free current message lookup costs about 12 ns more on Bun; isEmpty and
isRetry cost about 2 ns more. Legacy phrase lookup improves on Node. Other
changes are not established beyond the controls. No broad speedup is claimed.

Raw records: [Node](node24-process.json), [Bun](bun-process.json).
