# Earlier implementation measurements

These shared-process measurements describe the prior derived implementation, not
the independent 2.0.0 runtime. See [current records](results).

Sequential local measurements on Node 24.22.1 and Bun 1.4.0, 2026-10-26.
Median nanoseconds/call from seven alternating samples of 50,000 calls after
warmup; the harness verifies equivalent results and consumes parsed fields.

| Case | Node: upstream → VPM | Bun: upstream → VPM |
| --- | ---: | ---: |
| Test lowercase | 65 → 58 | 35 → 26 |
| Test uppercase | 69 → 58 | 52 → 21 |
| Test long subtype | 301 → 268 | 200 → 101 |
| Test invalid | 71 → 58 | 30 → 24 |
| Parse short | 154 → 162 | 118 → 178 |
| Parse suffix | 194 → 207 | 137 → 212 |
| Parse mixed case | 180 → 179 | 148 → 184 |
| Format | 97 → 95 | 54 → 54 |

Validation took less time in these cases, with no unconditional lowercase copy.
Parsing was up to 7% slower on Node and 24–55% slower on Bun. Type-is uses
`test()`, not `parse()`. These are microbenchmarks, not application throughput
measurements; there is no across-the-board speedup claim.
