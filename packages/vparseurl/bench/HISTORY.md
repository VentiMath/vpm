# Historical vparseurl measurements

These measurements describe the October implementation and shared-process harness.
They are retained for provenance, not current performance claims.

## Performance

Private caching has a cost: short first-time parses are slower than upstream.
Long request paths benefit from the simpler fast-path scan. Cached reads are close
on Bun and somewhat slower on Node in the local measurement below. These are
microbenchmarks, not application throughput or latency measurements.

Reproduce from the repository root:

```sh
node packages/vparseurl/bench/compare.cjs
bun packages/vparseurl/bench/compare.cjs
```

One local run on October 25, 2026, using Node 24.22.1 and Bun 1.4.0. Each cell is
**parseurl / vparseurl** in median nanoseconds per call across seven samples;
lower is better. Request object creation is outside the timed region.

| Workload | Node | Bun |
| --- | ---: | ---: |
| First parse: short path | 43 / 610 | 34 / 126 |
| First parse: path and query | 93 / 328 | 76 / 208 |
| First parse: 2 KB path | 6,571 / 593 | 3,208 / 360 |
| First parse: absolute URL | 663 / 1,334 | 1,096 / 1,122 |
| Cached current URL | 11 / 15 | 11 / 11 |
| Cached original URL | 11 / 15 | 10 / 11 |

Results vary with runtime, warmup, and garbage collection. The benchmark consumes
results and alternates implementation order. No application-level speedup is claimed.
