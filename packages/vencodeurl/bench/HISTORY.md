# Historical benchmark

Superseded same-process October 2026 measurements, retained as historical evidence.


Compare ordinary inputs against the upstream fixture from the repository root:

```sh
node packages/vencodeurl/bench/compare.cjs
bun packages/vencodeurl/bench/compare.cjs
```

The benchmark consumes results, varies inputs, and alternates implementation order.
It measures encoding calls, not application throughput or request latency.

One local run on October 25, 2026, using Node 24.22.1 and Bun 1.4.0. Each cell is
**encodeurl / vencodeurl** in median nanoseconds per call across seven samples of
50,000 calls; lower is better.

| Workload | Node | Bun |
| --- | ---: | ---: |
| Short plain URL | 193 / 88 | 105 / 56 |
| Already encoded URL | 207 / 106 | 149 / 82 |
| Spaces and markup | 866 / 757 | 634 / 570 |
| Unicode | 901 / 775 | 531 / 496 |
| 2 KB plain path | 2,535 / 2,407 | 7,828 / 3,908 |
| Many existing escapes | 880 / 1,094 | 2,043 / 1,212 |

Short ordinary URLs were about twice as fast in this run. The escape-heavy Node
case was slower; this is not a universal speedup. Results vary with the runtime,
warmup, and garbage collection.

