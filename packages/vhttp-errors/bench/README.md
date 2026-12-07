# Independent vhttp-errors benchmarks

December 6, 2026; Apple M1 Pro, Node 24.22.1 and Bun 1.4.4. Four isolated
process pairs alternate order; two same-upstream process pairs measure control
variation. Workers load one implementation, validate outside timing, retain results
and use matched iteration counts with warmup and twelve samples. Source hashes,
raw samples and orders are retained. No application throughput or memory claim.

```sh
OUTPUT=packages/vhttp-errors/bench/node24-process.json node packages/vhttp-errors/bench/process.cjs
OUTPUT=packages/vhttp-errors/bench/bun-process.json bun packages/vhttp-errors/bench/process.cjs
```

Nanoseconds per call, **upstream / VPM**. Percent changes summarize paired ratios;
they need not equal the ratio of separately summarized medians.

| Case | Node | Bun | Evidence: Node / Bun |
| --- | ---: | ---: | --- |
| factory 404 | 8666 / 6191 (-29.7%) | 1324 / 936 (-29.7%) | lower / lower |
| named constructor | 4902 / 5917 (+22.3%) | 436 / 543 (+24.6%) | unestablished / higher |
| custom properties | 9307 / 7556 (-15.3%) | 1570 / 989 (-37%) | unestablished / unestablished |
| annotate existing Error | 45 / 43 (-7%) | 31 / 19 (-39.3%) | unestablished / lower |

Lower/higher requires all pairs to agree beyond control variation. Unestablished
does not establish parity; this run has substantial control spread in some cases.

The control is the complete installed http-errors 2.0.1 dependency stack.
404 factory creation takes about 29% less time on Node/Bun. Direct named
construction costs about 107 ns more on Bun; the Node estimate is inconclusive.
Annotating an existing Error reuses an Error allocated before timing; it is not
an Error-construction benchmark. Properties and message inputs vary. Stack strings
are not read during timing, matching callers that hand errors to middleware.

Raw records: [Node](node24-process.json), [Bun](bun-process.json).
