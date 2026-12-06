# vparseurl measurements

Recorded December 5, 2026 on an Apple M1 Pro (macOS arm64), against parseurl 1.3.3.
These are URL/cache operations, not HTTP throughput or a prediction of app latency.
First-request cases allocate a fresh request inside the timed call for both variants.
They return both the request and parsed result in an equally allocated envelope,
retained by the harness. Keeping the request observable models middleware ownership
and prevents a disposable-request-only comparison from omitting its later lifetime.
Cached cases reuse one request populated before timing; the rewrite case alternates
its URL so every call reparses. The two-slot case parses current and original URLs
on each fresh request. Upstream output is frozen in a corpus outside timed workers.

Each worker loads only one timed implementation. Four comparison pairs alternate
order, and two identical-source control pairs measure noise. Each case warms for
150 ms and retains all 12 timed samples. Validation happens outside timing. No
outliers are discarded; raw reports retain process order, samples and source hashes.

The change is the median of paired process changes, not the ratio of the two
independent time summaries. Negative means less time. Lower/Higher requires every
pair to agree and exceed both the control spread and the 2% precision floor.
Inconclusive is not a speed claim; this is not a statistical confidence interval.

## Node 24.22.1

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| first request / short path | 17 | 374 | 2061.4% | 1.1% | Higher time |
| first request / path and query | 69 | 396 | 472.0% | 1.9% | Higher time |
| first request / 2 KB path | 4,841 | 438 | -90.9% | 0.6% | Lower time |
| first request / absolute URL | 517 | 817 | 58.6% | 0.9% | Higher time |
| first request / fragment | 316 | 615 | 94.2% | 2.9% | Higher time |
| cached / current | 8 | 14 | 78.8% | 17.0% | Higher time |
| cached / original | 13 | 20 | 50.4% | 10.0% | Higher time |
| cached / original fallback | 15 | 28 | 91.0% | 14.8% | Higher time |
| first request / current and original | 99 | 488 | 394.8% | 4.3% | Higher time |
| rewrite / current URL | 61 | 77 | 26.1% | 10.4% | Higher time |

[Raw samples, source hashes and controls](process-results/node24.json).

## Bun 1.4.4

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| first request / short path | 24 | 114 | 384.7% | 2.4% | Higher time |
| first request / path and query | 57 | 194 | 241.6% | 8.0% | Higher time |
| first request / 2 KB path | 2,601 | 306 | -88.3% | 1.0% | Lower time |
| first request / absolute URL | 723 | 1,017 | 40.5% | 4.5% | Higher time |
| first request / fragment | 431 | 657 | 52.5% | 6.9% | Higher time |
| cached / current | 1 | 8 | 1122.2% | 0.9% | Higher time |
| cached / original | 3 | 7 | 107.0% | 0.9% | Higher time |
| cached / original fallback | 8 | 15 | 93.7% | 117.2% | Inconclusive |
| first request / current and original | 93 | 241 | 161.7% | 3.9% | Higher time |
| rewrite / current URL | 45 | 64 | 41.4% | 12.1% | Higher time |

[Raw samples, source hashes and controls](process-results/bun.json).

Private WeakMap ownership adds allocation and lookup work on fresh requests. It
preserves frozen-request support, avoids middleware cache collisions and separates
raw keys from mutable results. A request record stores both URL slots without a
second WeakMap insertion. Long paths use native boundary searches instead of an
upstream JavaScript character loop. These implementation choices do not establish
that every operation is faster; read each measured case and its control spread.

[Historical measurements](HISTORY.md) used the earlier runtime and a shared-process
harness. They are not combined with these results.

## Reproduce

```sh
OUTPUT=packages/vparseurl/bench/process-results/node24.json node packages/vparseurl/bench/process.cjs
OUTPUT=packages/vparseurl/bench/process-results/bun.json bun packages/vparseurl/bench/process.cjs
```

Run sequentially on an idle machine. The shared bench-process.cjs verifier checks
raw-derived summaries, settings, fresh processes, balanced order and source hashes.
