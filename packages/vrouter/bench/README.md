# vrouter measurements

Recorded 2026-12-05 at `2bf5db35` on an Apple M1 Pro (macOS arm64), against Router 2.3.0. Later fixes restore distinct thenable warnings and hierarchical debug namespaces; retained source hashes describe that recorded revision.
One implementation runs per fresh process. Four comparison pairs alternate
upstream/VPM order; two identical-source control pairs measure noise. Each worker
warms up for 150 ms, validates output outside timing, and retains all 12 samples.
The checked-in corpus freezes normalized upstream outputs. No outliers are removed.
These are synchronous routing/application microbenchmarks, not network throughput
or a forecast of end-to-end VentiMath latency.

The change column is the median of paired process changes, so it need not equal
the ratio of the two independently summarized time columns. Negative means less
time. **Inconclusive** means the evidence does not clear the harness's control,
order and precision checks; it is not a speed claim.

## Node 24.22.1

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| register one static route | 4,793 | 1,162 | -76.0% | 6.3% | Lower time |
| register one parameter route | 4,954 | 1,491 | -69.6% | 1.2% | Lower time |
| register 20 mounted middleware | 20,878 | 2,247 | -89.3% | 3.1% | Lower time |
| dispatch one parameter | 583 | 534 | -7.8% | 1.0% | Lower time |
| dispatch escaped parameter | 684 | 653 | -4.3% | 0.8% | Inconclusive |
| dispatch through 20 middleware | 2,346 | 2,076 | -11.5% | 2.4% | Lower time |
| dispatch nested mergeParams | 1,476 | 1,415 | -5.4% | 0.4% | Lower time |
| dispatch query requiring full parse | 2,978 | 751 | -74.8% | 3.3% | Lower time |
| dispatch error recovery | 695 | 519 | -25.3% | 2.5% | Lower time |

[Raw processes, samples, source hashes and controls](process-results/node24.json).

## Bun 1.4.4

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| register one static route | 2,648 | 1,290 | -51.1% | 3.9% | Lower time |
| register one parameter route | 2,968 | 1,572 | -46.8% | 5.2% | Lower time |
| register 20 mounted middleware | 19,387 | 2,415 | -87.5% | 3.8% | Lower time |
| dispatch one parameter | 469 | 412 | -11.9% | 2.6% | Lower time |
| dispatch escaped parameter | 566 | 466 | -18.7% | 18.2% | Inconclusive |
| dispatch through 20 middleware | 2,656 | 2,017 | -22.2% | 25.5% | Inconclusive |
| dispatch nested mergeParams | 941 | 883 | -6.3% | 4.4% | Inconclusive |
| dispatch query requiring full parse | 3,497 | 994 | -71.9% | 12.1% | Lower time |
| dispatch error recovery | 661 | 573 | -14.8% | 6.7% | Inconclusive |

[Raw processes, samples, source hashes and controls](process-results/bun.json).

Registration and the complex-query pathname case show clear reductions on both runtimes. Several small dispatch differences, especially on Bun, remain inconclusive. No claim is made that every route is faster. The prior `compare.cjs` and `pathnames.cjs` artifacts measure the retired runtime and are retained as history.

## Reproduce

```sh
OUTPUT=packages/vrouter/bench/process-results/node24.json node packages/vrouter/bench/process.cjs
OUTPUT=packages/vrouter/bench/process-results/bun.json bun packages/vrouter/bench/process.cjs
```

Install the pinned conformance fixture first. Run one benchmark at a time on an
idle machine. The shared `scripts/bench-process.cjs` verifier checks process
isolation, balanced order, raw-derived summaries, settings and source hashes.
