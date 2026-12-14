# vbytes measurements

December 14, 2026. Each cell gives the upstream median followed by the VPM median in nanoseconds per call. The baseline is bytes 3.1.2. Both targets receive the same rotating inputs, verified outside the timed region.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| parse numeric | 3 / 3 ↑ | 4 / 4 |
| parse bare integers | 55 / 22 ↓ | 34 / 34 |
| parse body limits | 99 / 24 ↓ | 73 / 27 ↓ |
| parse decimal units | 119 / 71 ↓ | 81 / 52 ↓ |
| parse decimal PB | 119 / 109 ↓ | 66 / 78 ↑ |
| format defaults | 242 / 119 ↓ | 150 / 65 ↓ |
| format fixed | 122 / 147 ↑ | 110 / 68 ↓ |
| format unit | 239 / 225 ↓ | 124 / 136 |
| format grouping | 524 / 250 ↓ | 327 / 167 ↓ |

An arrow marks lower (↓) or higher (↑) time in all four pairs beyond both 2% and the largest difference in two upstream control pairs. Unmarked comparisons were inconclusive. Each implementation runs in a separate process. The run order alternates and each worker retains twelve samples after warmup.

String body limits are the relevant calls for request handling. Standalone numeric parsing includes a range check. Node fixed-decimal formatting and Bun fractional PB parsing take longer in this sample.

[Node samples](node24-process.json) and [Bun samples](bun-process.json). Run these commands one at a time from the repository root.

~~~sh
OUTPUT=packages/vbytes/bench/node24-process.json node packages/vbytes/bench/compare.cjs
OUTPUT=packages/vbytes/bench/bun-process.json bun packages/vbytes/bench/compare.cjs
~~~
