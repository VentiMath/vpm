# vproxy-addr measurements

December 13, 2026. Cells show median nanoseconds per call for
proxy-addr 2.0.8 with forwarded 0.2.0 and ipaddr.js 1.9.1 followed by VPM. Paired percentages can differ from
ratios of the rounded medians.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| compile IPv4 | 667 / 148 | 474 / 148 |
| compile mixed | 5800 / 977 | 4021 / 854 |
| compile 100 rules | 79508 / 19303 | 68331 / 17682 |
| IPv4 hit | 468 / 31 | 450 / 76 |
| IPv6 hit | 3018 / 200 | 2699 / 118 |
| mapped hit | 2770 / 234 | 2337 / 164 |
| 100 rules last hit | 1361 / 124 | 1095 / 135 |
| 100 rules miss | 1348 / 129 | 1146 / 142 |
| socket only | 69 / 9 | 48 / 20 |
| one forwarded hop | 675 / 95 | 573 / 124 |
| mixed chain | 7158 / 691 | 6215 / 499 |
| untrusted middle | 2357 / 313 | 1975 / 404 |

Compilation, compiled lookup and selection are timed separately. Compiling
100 IPv4 rules took 76.1% less time on Node and 74.3% less on Bun by paired
medians. Looking up the final rule in that set took 90.9% and 87.8% less.
The mixed IPv6 and mapped chain took 90.3% and 92.1% less respectively.
Bun's socket-only measurement was inconclusive given control variation.

Selection uses a precompiled policy. Its results include work done by both
dependencies, so the gains cannot be attributed solely to interval search.

Each comparison uses four pairs of fresh processes and two pairs of identical
upstream controls, with the starting implementation balanced. Each worker
validates results outside timing and retains all twelve timed samples. These
measurements cover individual operations. Express throughput was outside
the comparison.

[Node record](node24-process.json) and [Bun record](bun-process.json).
Earlier JSON files cover the prior implementation. Run sequentially from the root.

~~~sh
OUTPUT=packages/vproxy-addr/bench/node24-process.json node packages/vproxy-addr/bench/compare.cjs
OUTPUT=packages/vproxy-addr/bench/bun-process.json bun packages/vproxy-addr/bench/compare.cjs
~~~
