# vmerge-descriptors measurements

December 13, 2026. Each cell gives median nanoseconds per call for the pinned
merge-descriptors 2.0.0 control and VPM, in that order. The percentages in the raw records
use paired changes and can differ from ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| empty | 13 / 45 | 8 / 8 |
| three fields | 424 / 594 | 211 / 213 |
| twenty fields | 3365 / 3631 | 1512 / 1533 |
| skip existing | 269 / 369 | 70 / 79 |
| hidden and getter | 546 / 636 | 162 / 282 |
| function mixin | 10310 / 11602 | 4284 / 4549 |
| proxy source | 6020 / 6216 | 1657 / 1778 |

Node took more time for empty merges in all four pairs. The observed difference
was 32 ns at the median. Capturing symbols and validating arguments adds work
even when there is nothing to copy. Other Node comparisons and all Bun cases
were inconclusive given the process order and control variation. For example,
the Node 50-method function case measured 10.31 µs upstream and 11.60 µs in VPM.
The Express ordinary startup path already has its own specialized implementation.
The benchmark covers the general helper, including its proxy fallback. Only
shared behavior is timed because upstream ignores symbol keys.

The process harness runs each implementation in a fresh worker. Four comparison
pairs and two identical-upstream pairs balance which side runs first. Each
worker validates the output outside the clock and retains twelve timed samples.
No samples were removed. The records include source hashes, controls and order.
These measurements cover individual operations. Express throughput was not measured.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Earlier records in this folder describe previous implementations.

Run sequentially from the repository root.

```sh
OUTPUT=packages/vmerge-descriptors/bench/node24-process.json node packages/vmerge-descriptors/bench/compare.cjs
OUTPUT=packages/vmerge-descriptors/bench/bun-process.json bun packages/vmerge-descriptors/bench/compare.cjs
```
