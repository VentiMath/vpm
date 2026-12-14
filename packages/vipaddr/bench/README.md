# vipaddr measurements

December 13, 2026. Cells show median nanoseconds per call for
ipaddr.js 2.5.0 followed by VPM. Paired percentages can differ from
ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| parse IPv4 | 455 / 52 | 346 / 96 |
| parse IPv6 | 1462 / 232 | 874 / 108 |
| mapped to IPv4 | 2155 / 340 | 1524 / 191 |
| validate IPv4 | 230 / 30 | 114 / 86 |
| validate IPv6 | 727 / 175 | 436 / 81 |
| IPv4 CIDR | 4360 / 197 | 843 / 159 |
| IPv6 match | 9 / 9 | 20 / 13 |
| IPv6 format | 368 / 228 | 311 / 147 |
| IPv4 classification | 170 / 24 | 192 / 30 |

IPv6 parsing took 84.2% less time on Node and 87.6% less on Bun by
paired medians. Mapped-address conversion, CIDR parsing, IPv6 formatting and
IPv4 classification also took less time in all pairs beyond the control spread.
The standalone IPv6 match was inconclusive on both runtimes. Bun's IPv4 parse
and validation results also fell short of that threshold.

These inputs use shared behavior. The tests separately check malformed inputs,
preserved IPv4-compatible addresses and scope identifiers.

Each comparison uses four pairs of fresh processes and two pairs of identical
upstream controls, with the starting implementation balanced. Each worker
validates results outside timing and retains all twelve timed samples. These
measurements cover individual operations. Express throughput was outside
the comparison.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Earlier JSON files cover the prior implementation. Run sequentially from the root.

~~~sh
OUTPUT=packages/vipaddr/bench/node24-process.json node packages/vipaddr/bench/compare.cjs
OUTPUT=packages/vipaddr/bench/bun-process.json bun packages/vipaddr/bench/compare.cjs
~~~
