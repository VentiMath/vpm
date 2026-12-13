# vonce measurements

December 13, 2026. Each cell shows median nanoseconds per call for the pinned
once 1.4.0 control followed by VPM. Paired percentages in the records can
differ from ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| create and retain | 30 / 431 | 69 / 184 |
| create and first call | 31 / 390 | 72 / 185 |
| first and repeat | 33 / 427 | 71 / 187 |
| cached call | 5 / 5 | 1 / 2 |
| three decorations | 79 / 858 | 119 / 417 |
| 100 hidden fields | 32 / 535 | 210 / 494 |
| strict first call | 47 / 654 | 90 / 233 |

Every construction case took longer than upstream, beyond the control spread.
VPM allocates two protected status accessors and checks for symbol metadata
even on a plain callback. Upstream stores state in mutable fields. The
construction and first call together cost an extra 359 ns on Node and 113 ns
on Bun at the median. Express pays this when a server starts with a callback.
Cached calls were indistinguishable on Node and around 1 ns slower on Bun.

The process harness runs four comparison pairs and two identical-upstream
pairs, balancing which side runs first. Each implementation runs in a fresh
process. Each worker validates results outside timing and retains all twelve
samples. These measurements cover individual operations. Application throughput
was outside this comparison.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Older JSON files predate this rewrite. Reproduce sequentially from the root.

~~~sh
OUTPUT=packages/vonce/bench/node24-process.json node packages/vonce/bench/compare.cjs
OUTPUT=packages/vonce/bench/bun-process.json bun packages/vonce/bench/compare.cjs
~~~
