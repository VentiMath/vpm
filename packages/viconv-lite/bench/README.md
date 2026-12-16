# viconv-lite measurements

Each cell shows iconv-lite 0.7.3 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| utf8 encode | 158 → 134 · | 130 → 110 ↓ |
| utf8 decode | 329 → 164 ↓ | 148 → 96 · |
| utf16le encode | 159 → 120 ↓ | 80 → 39 ↓ |
| utf16le decode | 314 → 324 · | 108 → 85 · |
| utf16be encode | 1,228 → 229 ↓ | 776 → 240 ↓ |
| utf16be decode | 2,184 → 566 ↓ | 1,430 → 561 ↓ |
| utf32be encode | 10,117 → 3,034 ↓ | 2,993 → 2,831 · |
| utf32be decode | 4,018 → 3,952 · | 2,741 → 2,335 ↓ |
| windows1251 encode | 781 → 508 ↓ | 369 → 309 ↓ |
| windows1251 decode | 898 → 635 · | 607 → 452 ↓ |
| gb18030 encode | 2,365 → 2,055 ↓ | 1,936 → 2,170 ↑ |
| gb18030 decode | 2,500 → 2,439 · | 1,879 → 3,455 ↑ |
| three alias lookups | 320 → 409 ↑ | 310 → 347 · |
| UTF-8 JSON body in two writes | 476 → 523 · | 327 → 351 · |

UTF-16BE conversion takes less time on both runtimes. Three alias lookups take 28% longer on Node. GB18030 encode and decode take 12% and 88% longer on Bun. The two-write UTF-8 JSON result varies across process pairs. These are warm calls and exclude initial character-map construction.

[Workloads](compare.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
