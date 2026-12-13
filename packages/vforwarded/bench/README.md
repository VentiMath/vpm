# vforwarded measurements

December 13, 2026. Each cell shows median nanoseconds per call for the pinned
forwarded 0.2.0 control followed by VPM. Paired percentages in the records can
differ from ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| absent | 69 / 12 | 21 / 7 |
| empty | 71 / 17 | 25 / 9 |
| one IPv4 | 113 / 26 | 40 / 22 |
| one IPv6 | 120 / 26 | 44 / 19 |
| two hops | 148 / 69 | 56 / 39 |
| three hops | 171 / 87 | 67 / 70 |
| ten hops | 390 / 241 | 207 / 179 |
| 100 hops | 3564 / 2275 | 1878 / 1658 |
| blank entries | 145 / 135 | 61 / 80 |
| legacy connection | 112 / 29 | 48 / 24 |
| 16 KiB opaque token | 26469 / 382 | 13301 / 380 |
| 8 KiB padding | 13108 / 13166 | 10594 / 5509 |

The single IPv4 case took 76.9% less time on Node and 45.4% less on Bun
by paired medians. Two hops took 53.5% and 30.2% less respectively. The
100-hop case improved on both runtimes. These cases all cleared the
identical-code control spread.

On Bun the field containing blank entries took 80 ns versus 61 ns upstream.
The parser visits each comma-delimited span, even when the whole span trims
to nothing. Bun's three- and ten-hop differences and Node's padding-only case
were inconclusive. The harness checks all output arrays outside the clock.
Tab-padded entries have different semantics and are tested separately.

The process harness runs four comparison pairs and two identical-upstream
pairs, balancing which side runs first. Each implementation runs in a fresh
process. Each worker validates results outside timing and retains all twelve
samples. These measurements cover individual operations. Application throughput
was outside this comparison.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Older JSON files predate this rewrite. Reproduce sequentially from the root.

~~~sh
OUTPUT=packages/vforwarded/bench/node24-process.json node packages/vforwarded/bench/compare.cjs
OUTPUT=packages/vforwarded/bench/bun-process.json bun packages/vforwarded/bench/compare.cjs
~~~
