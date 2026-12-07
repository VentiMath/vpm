# Historical vms measurements

These October measurements describe the previous runtime and shared-process harness, not the independent implementation.

One local run on October 26, 2026. Cells are **ms / vms**, median nanoseconds per
call across seven samples of 50,000 calls after warmup. The benchmark covers
equivalent ordinary inputs, varies 32 inputs per case, consumes results, and
alternates implementation order. Corrected error and rounding cases are tested
separately. Lower is better.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Parse compact duration | 157 / 132 | 102 / 95 |
| Parse words | 139 / 118 | 124 / 119 |
| Parse bare number | 128 / 102 | 100 / 98 |
| Format milliseconds | 23 / 20 | 32 / 21 |
| Format short | 34 / 28 | 34 / 28 |
| Format long | 48 / 48 | 35 / 33 |

Parsing was about 15–20% faster on Node in this run, with smaller gains on Bun.
Formatting was similar or faster in these cases. The parser uses the validated
unit's initial letter to select its scale instead of constructing an alias table.
No startup, memory, or application-level speedup has been measured; timings vary
across runs and runtimes.
