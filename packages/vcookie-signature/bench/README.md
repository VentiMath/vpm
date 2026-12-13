# vcookie-signature measurements

December 13, 2026. Each cell gives median nanoseconds per call for the pinned
cookie-signature 1.2.2 control and VPM, in that order. The percentages in the raw records
use paired changes and can differ from ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| sign short | 1802 / 1571 | 592 / 561 |
| sign 4 KiB | 3662 / 3519 | 3093 / 3551 |
| verify short | 1984 / 2274 | 893 / 869 |
| verify KeyObject | 1946 / 2202 | 839 / 786 |
| verify 4 KiB | 9753 / 4406 | 4891 / 3335 |
| wrong key | 2186 / 2402 | 1185 / 811 |
| malformed 4 KiB | 7579 / 1489 | 5256 / 329 |

On Bun, verification of 4 KiB cookies, wrong keys and malformed 4 KiB input
took less time in every comparison beyond the control spread. Short verification
on Node took more time in all four pairs. The size of the difference is uncertain.
Node's identical-code controls varied sharply, so no Node speedup is established.
VPM validates and decodes the supplied tag before comparing raw digests. For
large inputs that avoids rebuilding two payload-sized comparison buffers.

The process harness runs each implementation in a fresh worker. Four comparison
pairs and two identical-upstream pairs balance which side runs first. Each
worker validates the output outside the clock and retains twelve timed samples.
No samples were removed. The records include source hashes, controls and order.
These measurements cover individual operations. Express throughput was not measured.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Earlier records in this folder describe previous implementations.

Run sequentially from the repository root.

```sh
OUTPUT=packages/vcookie-signature/bench/node24-process.json node packages/vcookie-signature/bench/compare.cjs
OUTPUT=packages/vcookie-signature/bench/bun-process.json bun packages/vcookie-signature/bench/compare.cjs
```
