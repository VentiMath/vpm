# Historical measurements

These October measurements describe the previous runtime and shared-process harness.

Without an installed package path, the benchmark uses the fixture/shims described
above. These measurements use the installed full `http-errors` 2.0.1 stack.
One local run on October 26, 2026; **upstream / VPM**, median nanoseconds per call,
seven alternating samples of 50,000 calls after warmup, with results consumed.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Factory 404 | 8,501 / 6,634 | 794 / 506 |
| Named constructor | 5,594 / 6,373 | 380 / 530 |
| Factory with properties | 11,985 / 8,742 | 1,076 / 587 |
| Annotate existing Error | 55 / 43 | 38 / 24 |

Factory cases took 22–45% less time, while **direct named constructors took
14–40% more time**. The existing-Error case reuses an Error created outside timing.
These are individual-call measurements, not application latency or throughput;
results vary by runtime and run.
