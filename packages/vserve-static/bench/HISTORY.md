# Previous derived-runtime measurements

These October 26 measurements use the old runtime and shared-process harness, not the independent rewrite.

From the repository root, after installing the pinned consumers:

```sh
node packages/vserve-static/bench/compare.cjs scripts/consumers/node_modules/serve-static
bun packages/vserve-static/bench/compare.cjs scripts/consumers/node_modules/serve-static
# Isolate the wrapper by sharing VPM dependencies on both sides:
node packages/vserve-static/bench/compare.cjs
bun packages/vserve-static/bench/compare.cjs
```

One local run on October 26, 2026. Cells are **upstream / VPM**, in median
microseconds per completed request. Seven alternating samples of 200 sequential
requests follow 50 warmup requests per implementation. Outputs are compared
before timing and consumed during timing. Middleware is constructed once, outside
timing. These tests use keep-alive, warm filesystem caches, localhost HTTP, no TLS,
and no request concurrency.

| Workload | Complete stack, Node 24.22.1 | Complete stack, Bun 1.4.0 | Shared dependencies, Node | Shared dependencies, Bun |
| --- | ---: | ---: | ---: | ---: |
| 4 KiB file GET | 220.9 / 243.6 | 246.9 / 260.5 | 289.6 / 250.4 | 230.5 / 224.6 |
| HEAD | 129.1 / 134.6 | 113.0 / 130.2 | 178.6 / 190.9 | 116.5 / 118.5 |
| Directory redirect | 119.4 / 127.7 | 111.4 / 123.3 | 142.8 / 137.4 | 120.4 / 117.7 |
| 405 | 77.6 / 78.9 | 83.2 / 74.5 | 93.7 / 102.0 | 75.6 / 75.6 |
| Missing file | 104.7 / 116.8 | 119.9 / 126.5 | 119.7 / 120.6 | 115.0 / 108.6 |

Against the complete upstream stack, GET was **6–10% slower**, HEAD **4–15%
slower**, redirects **7–11% slower**, and missing files **5–12% slower**. The
405 path was close on Node and about 10% faster on Bun. The shared-dependency
comparison was mixed. Independent runs have different baselines; these results
do not establish a reliable wrapper speedup, production throughput improvement,
tail-latency improvement, or memory reduction.
