# Historical measurements

These October measurements describe the previous implementation and shared-process harness.

One local run on October 26, 2026. Cells are **statuses / vstatuses**, median
nanoseconds per call over seven samples of 50,000 calls after warmup. The
benchmark varies inputs, verifies equal results, consumes outputs, and alternates
implementation order. Lower is better.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Numeric code | 12 / 28 | 66 / 45 |
| Numeric string | 16 / 58 | 40 / 42 |
| Reason phrase | 133 / 109 | 93 / 97 |
| Direct message table | 9 / 28 | 8 / 19 |

**This is primarily an integrity and API improvement.** Frozen tables and stricter
validation have a measured cost, especially on Node. Direct table lookup was
slower on both runtimes in this run. No startup, memory, or application throughput
improvement is claimed. Microbenchmark results vary across runs and runtimes.
