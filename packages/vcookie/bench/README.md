# vcookie benchmarks

Recorded December 9, 2026 on Node 24.22.1 and Bun 1.4.4, macOS arm64.
One timed implementation per fresh process, four balanced AB/BA comparison pairs,
two identical-source control pairs, 12 rounds, 150 ms warmup and consumed results.
Output validation and calibration run outside timing. Raw samples are untrimmed;
comparisons use process medians. Control spread measures observed variability,
not a confidence interval or a guarantee about another machine.

Baselines: cookie **0.7.2** for legacy calls, **2.0.2** for the four current APIs.

| Case | Node upstream → VPM ns | Bun upstream → VPM ns |
| --- | ---: | ---: |
| legacy parse five | 450 → 570 | 304 → 636 |
| legacy Express serialize | 137 → 145 | 66 → 73 |
| parseCookie five | 445 → 561 | 328 → 665 |
| parseCookie Unicode | 3,516 → 4,162 | 494 → 688 |
| stringifyCookie five | 317 → 475 | 119 → 184 |
| stringifySetCookie plain | 54 → 83 | 33 → 36 |
| stringifySetCookie attributes | 593 → 751 | 193 → 264 |
| parseSetCookie attributes | 756 → 944 | 761 → 1,324 |

All measured cases retain some overhead. Legacy Express serialization is 145 ns
versus 137 ns on Node (about 6%); its Bun result is unestablished beyond the
control spread. Five-cookie parsing is about 25–27% slower on Node and about
2× upstream on Bun. Other modern operations remain slower as the table shows.
These results do not establish an application speedup. Safe ages, genuine Dates,
single-read attributes, explicit modern types and isolated maps remain enabled.

[Node raw samples](node24-process.json), [Bun raw samples](bun-process.json)
and [harness](compare.cjs). Each record includes source hashes, worker identities,
per-pair comparisons and control spread. Older JSON files in this directory
are historical results for the replaced runtime and older mixed-process harnesses;
they must not be used to describe the current implementation.

```sh
OUTPUT=/tmp/vcookie-node.json node packages/vcookie/bench/compare.cjs
OUTPUT=/tmp/vcookie-bun.json bun packages/vcookie/bench/compare.cjs
```

Run sequentially with other tests and benchmarks idle.
