# vpath-to-regexp measurements

Recorded 2026-12-05 on an Apple M1 Pro (macOS arm64), against path-to-regexp 8.4.2.
These results measure the independent compiler and existing VPM parser, matching,
URL generation and serialization implementations. They are component measurements,
not HTTP throughput. Construction and steady-state operations are separate.

Each worker loads only one timed implementation. Four comparison pairs alternate
process order; two identical-source control pairs measure noise. Each case warms
up for 150 ms and retains all 12 timed samples. Frozen expected outputs are checked
outside timing. No samples are removed. Raw reports include source hashes.

The change is the median of paired process changes; it need not equal the ratio
of the two independently summarized time columns. Negative means less time.
A difference is marked Lower/Higher only when every pair agrees and clears both
the identical-source control spread and a 2% precision floor. Inconclusive is not
a claim of a speed difference. This is a descriptive check, not a confidence interval.

## Node 24.22.1

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| parse / parameters | 471 | 188 | -60.2% | 1.1% | Lower time |
| parse / optional | 408 | 348 | -14.4% | 7.3% | Lower time |
| parse / long | 11,303 | 146 | -98.7% | 2.5% | Lower time |
| regexp / parameters | 1,677 | 1,395 | -16.7% | 13.4% | Inconclusive |
| regexp / optional | 3,526 | 3,632 | 4.0% | 6.6% | Inconclusive |
| regexp / wildcard | 840 | 1,064 | 27.4% | 13.4% | Higher time |
| regexp / 32 alternatives | 17,556 | 19,189 | 10.0% | 1.4% | Higher time |
| regexp / path array | 2,768 | 2,903 | 6.4% | 0.8% | Higher time |
| match / parameter | 173 | 74 | -57.4% | 0.9% | Lower time |
| match / percent decoding | 192 | 198 | 3.9% | 4.0% | Inconclusive |
| match / wildcard | 379 | 312 | -17.8% | 6.3% | Lower time |
| match / prefix | 205 | 82 | -60.3% | 5.0% | Lower time |
| match / long failure | 3,061 | 3,018 | -0.4% | 12.1% | Inconclusive |
| matcher build / parameter | 997 | 1,065 | 8.5% | 2.3% | Higher time |
| template build / optional | 503 | 352 | -29.2% | 5.4% | Lower time |
| generate / optional | 183 | 133 | -27.8% | 1.5% | Lower time |
| generate / wildcard | 257 | 253 | -1.8% | 1.5% | Inconclusive |
| stringify / parameters | 315 | 347 | 11.1% | 5.6% | Higher time |

[Raw samples, process order, source hashes and controls](process-results/node24.json).

## Bun 1.4.4

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| parse / parameters | 292 | 192 | -34.4% | 2.3% | Lower time |
| parse / optional | 291 | 372 | 27.9% | 6.4% | Higher time |
| parse / long | 9,882 | 494 | -94.9% | 0.8% | Lower time |
| regexp / parameters | 1,343 | 1,035 | -21.5% | 3.6% | Inconclusive |
| regexp / optional | 2,746 | 2,809 | 2.5% | 5.6% | Inconclusive |
| regexp / wildcard | 668 | 796 | 19.9% | 2.7% | Higher time |
| regexp / 32 alternatives | 14,004 | 14,945 | 6.4% | 3.3% | Higher time |
| regexp / path array | 2,543 | 2,573 | 0.2% | 1.5% | Inconclusive |
| match / parameter | 98 | 54 | -44.5% | 3.6% | Lower time |
| match / percent decoding | 105 | 111 | 4.6% | 4.5% | Inconclusive |
| match / wildcard | 262 | 212 | -19.3% | 6.0% | Lower time |
| match / prefix | 99 | 64 | -35.8% | 7.7% | Lower time |
| match / long failure | 1,081 | 1,078 | -0.2% | 0.7% | Inconclusive |
| matcher build / parameter | 856 | 847 | 1.4% | 1.8% | Inconclusive |
| template build / optional | 547 | 422 | -24.7% | 8.1% | Lower time |
| generate / optional | 115 | 80 | -29.5% | 7.0% | Lower time |
| generate / wildcard | 156 | 171 | 9.2% | 3.3% | Inconclusive |
| stringify / parameters | 93 | 153 | 65.8% | 3.3% | Higher time |

[Raw samples, process order, source hashes and controls](process-results/bun.json).

The independent compiler avoids per-token intermediate operation objects and emits
ordinary routes directly from validated private tokens. Optional routes still
expand ordered alternatives within the existing limit. Matching and generated URLs
retain all validation and snapshot guarantees. Stringification and wildcard URL
generation retain extra work for the documented correctness checks; the tables
include those costs. The original shared-process October results and compare.cjs
are historical, not claims about this runtime.

## Reproduce

```sh
OUTPUT=packages/vpath-to-regexp/bench/process-results/node24.json node packages/vpath-to-regexp/bench/process.cjs
OUTPUT=packages/vpath-to-regexp/bench/process-results/bun.json bun packages/vpath-to-regexp/bench/process.cjs
```

Run these sequentially on an idle machine. The shared bench-process.cjs verifier
checks all settings, process isolation, order, raw-derived summaries and source hashes.
