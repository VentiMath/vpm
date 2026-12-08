# vvary measurements

Node 24.22.1 and Bun 1.4.4, December 7, 2026 (UTC December 8). Current APIs are compared with vary 2.0.0 using isolated workers: four balanced AB/BA comparison pairs, two identical-source controls, twelve untrimmed rounds, equal paired iteration counts and result validation outside timing. No concurrent VPM test or benchmark suite ran.

| Case | Node upstream → VPM, ns | Bun upstream → VPM, ns |
| --- | ---: | ---: |
| first field | 81 → 81 | 58 → 69 |
| duplicate | 143 → 153 | 113 → 160 |
| append field | 120 → 130 | 100 → 106 |
| wildcard | 163 → 141 | 148 → 117 |
| HTTP whitespace | 219 → 317 | 271 → 326 |
| 1000 fields | 1,212,464 → 130,527 | 2,406,748 → 107,887 |
| parse list | 82 → 83 | 54 → 53 |
| format list | 83 → 136 | 33 → 61 |
| response append | 128 → 143 | 125 → 127 |

Large lists use set membership instead of repeated linear searches. Small calls retain validation and input snapshots; these checks do not imply that every operation is faster. Formatting and whitespace-list appends still have measurable overhead. Consult the raw reports for process order, per-case control spread and whether a difference exceeded that spread in every pair. These are helper measurements, not end-to-end HTTP timings.

[Node samples](node24-process.json), [Bun samples](bun-process.json). Historical mixed-process measurements are superseded, not comparable baselines.

```sh
OUTPUT=/tmp/vary-node.json node packages/vvary/bench/compare.cjs
OUTPUT=/tmp/vary-bun.json bun packages/vvary/bench/compare.cjs
```
