# vrange-parser measurements

Node 24.22.1 and Bun 1.4.4, December 7, 2026 (UTC December 8). The current 2.0 API is compared against range-parser 2.0.0, using four balanced AB/BA process pairs and two identical-source control pairs. Each worker loads only one implementation. Twelve untrimmed rounds, equal iterations within each pair, validation outside timing, and source hashes are retained. No concurrent VPM tests or benchmarks ran.

| Case | Node upstream → VPM, ns | Bun upstream → VPM, ns |
| --- | ---: | ---: |
| closed range | 92 → 94 | 83 → 90 |
| open range | 69 → 95 | 88 → 91 |
| suffix | 65 → 91 | 87 → 88 |
| 8 separate ranges | 294 → 335 | 307 → 287 |
| mixed invalid and valid | 146 → 177 | 158 → 160 |
| huge decimal endpoint | 1,024 → 771 | 1,007 → 541 |
| combine overlaps | 232 → 198 | 110 → 108 |
| combine disjoint | 362 → 364 | 121 → 127 |
| format two ranges | 133 → 148 | 74 → 89 |

Very long decimal endpoints take 25% less time on Node and 46% less on Bun, beyond the control spread in every pair. Node open-ended and suffix cases take 36–39% longer (about 25 ns); preserving strict unit validation is part of this implementation. Bun closed/open cases add a few nanoseconds. The other apparent differences generally overlap noise or identical-source control spread, so no gain is established for them. Public combining also validates unsafe/sparse inputs. These are helper microbenchmarks, not HTTP throughput measurements.

[Node samples](node24-process.json), [Bun samples](bun-process.json). These isolated results supersede the historical mixed-process records; older records are retained only as history.

```sh
OUTPUT=/tmp/ranges-node.json node packages/vrange-parser/bench/compare.cjs
OUTPUT=/tmp/ranges-bun.json bun packages/vrange-parser/bench/compare.cjs
```
