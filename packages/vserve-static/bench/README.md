# Independent static middleware benchmarks

Recorded December 6, 2026, Node 24.22.1 and Bun 1.4.4. Complete upstream
`serve-static` 2.2.1 and its dependencies are compared with VPM’s complete
stack. Middleware is created once outside timing. Each fresh worker loads one
implementation; four process pairs alternate order and two identical-source
pairs measure variation. All twelve samples per worker remain in the reports.

Requests are sequential localhost HTTP with keep-alive and warm files. Output
checks and warmup are outside timing. Positive change means more time.

| Case | Node upstream / VPM µs | Paired change | Bun upstream / VPM µs | Paired change |
| --- | ---: | ---: | ---: | ---: |
| 4 KiB GET | 207.9 / 204.8 | -1.7% | 216.8 / 235.6 | +11.4% |
| HEAD | 117.3 / 113.5 | +1.3% | 109.5 / 107.2 | +1.7% |
| 304 | 99.8 / 118.6 | +14.7% | 106.2 / 122.9 | +6.9% |
| range | 205.1 / 192.6 | -2.3% | 215.5 / 187.1 | -8.2% |
| directory redirect | 104.9 / 111.4 | +2.9% | 106.5 / 103.4 | +3.4% |
| 405 | 72.1 / 68.8 | -4.5% | 58.2 / 62.9 | +2.7% |
| missing file | 120.5 / 99.2 | -9.8% | 111.7 / 92.9 | -10.2% |

No case establishes a consistent direction beyond the control spread in every
pair. These measurements demonstrate exercised paths, not a speedup or parity.
They include the vsend performance follow-up; they do not isolate wrapper cost.
They do not cover concurrent throughput, cold disks, TLS, memory or tail latency.
Paired change is the median of within-pair changes, not the ratio of the two
displayed marginal medians.

Raw data, source hashes and control results: [Node](node24-process.json),
[Bun](bun-process.json). Earlier runtime/harness results remain in [HISTORY.md](HISTORY.md).

```sh
npm --prefix scripts/serve-static-conformance ci --ignore-scripts
OUTPUT=report.json node packages/vserve-static/bench/process.cjs
OUTPUT=report.json bun packages/vserve-static/bench/process.cjs
```

Run runtimes sequentially without concurrent benchmarks or test workloads.
