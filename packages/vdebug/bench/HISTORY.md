# Historical vdebug measurements

These October measurements describe the previous runtime and shared-process harness, not the independent logger and adapters.

One local run on October 26, 2026. Cells are **debug / vdebug**, median nanoseconds
per call across seven samples of 50,000 calls after warmup. Inputs vary, results
are consumed, and implementation order alternates.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Prefix wildcard | 56 / 22 | 39 / 24 |
| Middle wildcard | 91 / 42 | 71 / 36 |
| Excluded namespace | 100 / 27 | 128 / 22 |
| Repeated-prefix failure | 3,815 / 462 | 2,476 / 46 |
| Cached disabled call | 9 / 9 | 51 / 61 |
| Enabled call, no I/O | 407 / 418 | 263 / 256 |
| Configure ten patterns | 472 / 1,708 | 499 / 2,797 |

Namespace matching improved in these cases, particularly repeated-prefix misses.
**Configuration became slower** because it compiles filters. Cached disabled
calls and enabled-call processing were close on Node; the disabled Bun case was
slower. Enabled-call measurements use the shared core with a minimal formatting
adapter and sink, excluding terminal formatting and I/O. These results do not
establish application throughput, startup, or terminal-writing improvements and
vary across runs and runtimes.
