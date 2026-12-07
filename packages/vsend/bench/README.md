# HTTP delivery performance follow-up

Recorded December 6, 2026 on Node 24.22.1 and Bun 1.4.4. Four balanced process
pairs compare implementations; two identical-source pairs measure variation.
Each worker loads one implementation. Twelve raw samples remain untrimmed.
Requests are sequential over localhost HTTP with keep-alive and warm files.

The change removes duplicate containment checks, uses native response lifecycle
events for native responses, shares immutable default option lists, avoids
conditional-header scan allocations, and reuses only VPM-owned option snapshots.
The profile identified path normalization, option preparation and completion
watching among server-side costs. It does not assign a causal percentage to each.

## Complete requests against upstream send 1.2.1

| Case | Node upstream / VPM µs | Paired change | Bun upstream / VPM µs | Paired change |
| --- | ---: | ---: | ---: | ---: |
| 4 KiB GET | 167.9 / 176.1 | +5.4% | 138.1 / 142.1 | +3.0% |
| HEAD | 94.9 / 97.1 | -1.2% | 73.2 / 79.6 | +8.8% |
| 1 KiB range | 165.9 / 150.8 | -14.3% | 136.8 / 135.5 | -1.0% |
| 304 | 88.3 / 89.2 | +2.0% | 74.2 / 76.5 | +3.2% |

## Comparisons with the previous VPM implementation

The control is commit `f28b9824`, with the same current dependency stack.
Its three runtime files are extracted from Git and verified against [previous.json](previous.json).

| Case | Node paired change | Bun paired change |
| --- | ---: | ---: |
| 4 KiB GET | -9.5% | -5.0% |
| HEAD | -8.5% | -3.8% |
| 1 KiB range | -4.1% | +2.0% |
| 304 | -9.8% | +10.5% |

## Longer HEAD and 304 batches

Each operation in this follow-up completes 256 requests. This increases work
per sample while retaining separate processes, fixed within-pair counts and
identical-source controls. These are additional observations, not replacements
for the shorter runs.

| Baseline / runtime | HEAD paired change | 304 paired change |
| --- | ---: | ---: |
| upstream / Node | +9.2% | +7.9% |
| upstream / Bun | +9.8% | +13.0% |
| previous VPM / Node | -13.9% | -6.1% |

The longer previous-VPM comparison on Bun stopped at the shared harness’s
180-second worker timeout, so it has no completed result. Its cause is unresolved.
The completed shorter comparison remains above.

**The original gaps are not conclusively eliminated.** Short runs put Node HEAD
near upstream and Bun 304 about 3% higher, but longer runs still show roughly
9% and 13% overhead, respectively. Neither direction clears the control spread
in every pair. Before/after comparisons are also too variable for a reliable
speedup claim. The changes remove identifiable work and preserve correctness;
they do not establish parity, throughput or memory improvements.

Positive change means more time. Paired medians need not equal the ratio of
marginal medians. No concurrency, TLS, cold filesystem or production tail-latency
claim follows from these measurements.

Raw records:
- [node24-process](node24-process.json)
- [bun-process](bun-process.json)
- [node24-previous](node24-previous.json)
- [bun-previous](bun-previous.json)
- [node24-steady](node24-steady.json)
- [bun-steady](bun-steady.json)
- [node24-steady-previous](node24-steady-previous.json)

Earlier rewrite records remain in [history](history/2026-12-06-initial-node24-process.json)
and [HISTORY.md](HISTORY.md).

```sh
npm --prefix scripts/send-conformance ci --ignore-scripts
OUTPUT=report.json node packages/vsend/bench/process.cjs
OUTPUT=report.json bun packages/vsend/bench/process.cjs
OUTPUT=report.json node packages/vsend/bench/process.cjs --previous
# The previous Git commit must be present locally.
OUTPUT=report.json node packages/vsend/bench/steady.cjs
```

Run commands sequentially without competing test/benchmark workloads.
