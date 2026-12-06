# vexpress measurements

Recorded 2026-12-05 at `a2ac6bce` on an Apple M1 Pro (macOS arm64), against Express 5.3.0. The later zero-argument redirect correction is outside these measured cases; the retained source hashes describe that recorded revision.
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
| create application | 20,428 | 10,389 | -49.4% | 1.6% | Lower time |
| register one route | 29,053 | 12,425 | -56.7% | 1.6% | Lower time |
| send short string with ETag | 2,141 | 1,940 | -9.4% | 6.0% | Inconclusive |
| send JSON with ETag | 2,896 | 2,042 | -28.6% | 5.6% | Lower time |
| parameter plus query JSON | 3,572 | 2,988 | -16.2% | 4.9% | Lower time |
| extended query JSON | 5,749 | 4,862 | -15.2% | 3.8% | Lower time |
| 20 middleware then JSON | 5,607 | 4,718 | -15.7% | 5.7% | Lower time |
| mounted application JSON | 4,243 | 3,403 | -20.8% | 6.9% | Lower time |
| negotiate and send JSON | 5,670 | 4,103 | -28.0% | 5.5% | Lower time |

[Raw processes, samples, source hashes and controls](process-results/node24.json).

## Bun 1.4.4

| Case | Upstream ns/op | VPM ns/op | Paired change | Max control difference | Evidence |
|---|---:|---:|---:|---:|---|
| create application | 6,960 | 7,001 | +2.8% | 1.2% | Inconclusive |
| register one route | 10,756 | 9,119 | -16.0% | 4.1% | Lower time |
| send short string with ETag | 1,607 | 1,216 | -24.8% | 7.0% | Lower time |
| send JSON with ETag | 2,222 | 1,256 | -43.5% | 2.6% | Lower time |
| parameter plus query JSON | 2,657 | 2,140 | -19.5% | 2.0% | Lower time |
| extended query JSON | 4,678 | 3,785 | -18.3% | 7.6% | Lower time |
| 20 middleware then JSON | 3,899 | 3,823 | -0.4% | 1.6% | Inconclusive |
| mounted application JSON | 3,143 | 2,449 | -22.6% | 7.8% | Lower time |
| negotiate and send JSON | 4,712 | 3,501 | -24.9% | 3.6% | Lower time |

[Raw processes, samples, source hashes and controls](process-results/bun.json).

Node application creation takes about half the time; JSON response cases show lower time on both runtimes. Bun application creation and its 20-middleware case remain inconclusive, as does the Node short-string case. The prior comparison and startup artifacts measure the retired runtime and are retained as history.

## Reproduce

```sh
OUTPUT=packages/vexpress/bench/process-results/node24.json node packages/vexpress/bench/process.cjs
OUTPUT=packages/vexpress/bench/process-results/bun.json bun packages/vexpress/bench/process.cjs
```

Install the pinned conformance fixture first. Run one benchmark at a time on an
idle machine. The shared `scripts/bench-process.cjs` verifier checks process
isolation, balanced order, raw-derived summaries, settings and source hashes.
