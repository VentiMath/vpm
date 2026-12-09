# vcontent-disposition benchmarks

Recorded December 9, 2026 on Node 24.22.1 and Bun 1.4.4, macOS arm64.
One timed implementation per fresh process, four balanced AB/BA comparison pairs,
two identical-source control pairs, 12 rounds, 150 ms warmup and consumed results.
Output validation and calibration run outside timing. Raw samples are untrimmed;
comparisons use process medians. Control spread measures observed variability,
not a confidence interval or a guarantee about another machine.

Current baseline: content-disposition **3.1.0**.

| Case | Node upstream → VPM ns | Bun upstream → VPM ns |
| --- | ---: | ---: |
| create ASCII | 123 → 85 | 65 → 38 |
| create Unicode | 560 → 441 | 353 → 280 |
| parse short | 136 → 158 | 93 → 218 |
| parse extended | 446 → 465 | 304 → 522 |
| parse multipart | 336 → 583 | 241 → 661 |
| parse mixed case | 159 → 179 | 195 → 292 |
| parse 4 KiB quoted | 6,578 → 482 | 7,826 → 596 |
| parse dense escapes | 3,361 → 5,221 | 3,213 → 5,496 |
| format ASCII | 96 → 110 | 43 → 41 |
| format Unicode | 243 → 271 | 132 → 152 |
| encode Unicode | 206 → 186 | 124 → 127 |
| decode Latin-1 | 101 → 142 | 117 → 148 |

Filename creation and long plain quoted parsing improve on both runtimes.
Short and extended parsing still cost more on Bun; multipart parsing, densely
escaped values, Unicode formatting and Latin-1 decoding remain slower. Node
extended/mixed-case parsing and Bun ASCII formatting/Unicode encoding are
unestablished at this precision. These are utility timings, not measured HTTP
throughput or latency gains. The independent rewrite retains the documented
validation and duplicate protections.

The initial independent scanner took 987 ns for Node short parsing and 7,407 ns
for a 4 KiB quoted field. Bounded native span searches, common literal keys and
direct filename emission reduced those costs before these final measurements.
Those initial diagnostic runs are not the current performance baseline.

[Node raw samples](node24-process.json), [Bun raw samples](bun-process.json)
and [harness](compare.cjs). Each record includes source hashes, worker identities,
per-pair comparisons and control spread. Older JSON files in this directory
are historical results for the replaced runtime and older mixed-process harnesses;
they must not be used to describe the current implementation.

```sh
OUTPUT=/tmp/vcontent-disposition-node.json node packages/vcontent-disposition/bench/compare.cjs
OUTPUT=/tmp/vcontent-disposition-bun.json bun packages/vcontent-disposition/bench/compare.cjs
```

Run sequentially with other tests and benchmarks idle.
