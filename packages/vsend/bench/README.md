# Completed HTTP request benchmarks

Recorded December 6, 2026 on Node 24.22.1 and Bun 1.4.4. Each worker loads only
one implementation. The upstream control is installed `send` 1.2.1 with its own
complete dependency stack; VPM uses its declared VPM dependencies.

Four comparison pairs alternate execution order; two identical-upstream pairs
measure process/environment variation. Twelve raw samples per worker are retained.
Setup, output assertions and warmup are outside timing. Requests use localhost
HTTP, keep-alive, a warm filesystem and one sequential connection.

| Case | Node upstream / VPM µs | Paired change | Bun upstream / VPM µs | Paired change |
| --- | ---: | ---: | ---: | ---: |
| 4 KiB GET | 166.0 / 177.9 | +7.1% | 148.9 / 153.5 | +3.1% |
| HEAD | 91.4 / 106.4 | +12.3% | 77.5 / 83.9 | +7.5% |
| 1 KiB range | 165.7 / 162.6 | +1.7% | 144.3 / 147.5 | +2.0% |
| 304 | 89.0 / 102.3 | +9.9% | 73.4 / 81.6 | +11.2% |

Paired change is the median of each process pair’s change, so it need not equal
the ratio of the two displayed marginal medians. Positive means more time.

**No broad speedup is demonstrated.** Node HEAD has higher time in every pair
beyond the identical-source spread (+12.3% median), as does Bun 304 (+11.2%).
The other differences do not clear those controls. Some controls are noisy:
Bun HEAD varies by as much as 64.1% between identical-source processes. All
samples remain in the records; no outliers are removed.

The independent runtime retains option snapshots, strict validators, early
completion watching and guarded stream cleanup. These measurements do not
isolate the cost of those checks or establish why a case is slower.
They do not measure concurrency, cold disks, TLS, HTTP/2, memory or production
tail latency. Correctness and ownership are the purpose of this rewrite.

Raw reports: [Node](node24-process.json), [Bun](bun-process.json).
Each includes source/fixture hashes, per-worker samples and control results.

```sh
npm --prefix scripts/send-conformance ci --ignore-scripts
OUTPUT=packages/vsend/bench/node24-process.json node packages/vsend/bench/process.cjs
OUTPUT=packages/vsend/bench/bun-process.json bun packages/vsend/bench/process.cjs
```

Run the two commands sequentially without competing tests or benchmarks.
The older shared-process harness and measurements remain in [HISTORY.md](HISTORY.md).
