# Historical benchmark

Superseded same-process October 2026 measurements, retained as historical evidence.


From the repository root:

```sh
node packages/vescape-html/bench/compare.cjs
bun packages/vescape-html/bench/compare.cjs
```

The benchmark varies 32 inputs per workload, checks matching output, consumes
results, and alternates implementation order. Each result is the median of seven
samples of 50,000 calls after warmup. It measures individual escaping calls, not
HTTP throughput or request latency.

One local run on October 26, 2026. Each cell is **escape-html / vescape-html** in
nanoseconds per call; lower is better.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Short plain text | 22 / 23 | 18 / 34 |
| Short redirect text | 70 / 59 | 70 / 44 |
| Short markup | 208 / 206 | 152 / 162 |
| 2 KB plain text | 120 / 119 | 113 / 115 |
| 2 KB, early escape | 4,079 / 199 | 2,592 / 166 |
| 2 KB, late escape | 173 / 161 | 163 / 157 |
| 2 KB, sparse escapes | 4,359 / 946 | 2,876 / 678 |
| 1 KB, dense escapes | 5,938 / 6,434 | 5,019 / 4,877 |
| Unicode with escapes | 2,530 / 2,921 | 1,631 / 1,940 |

Long sparse text benefits most: roughly 4–5 times faster for the mixed sparse
case, and 16–20 times faster with one early escape. Short plain text was slower
on Bun in this run; dense Node input and the Unicode workload also regressed.
Results vary with runtime, warmup, and garbage collection. There is no universal
speedup or measured application-level performance gain.

