# vqs measurements

Each cell shows qs 6.17.2 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| parse / short flat | 766 → 720 ↓ | 477 → 431 · |
| parse / 20 fields | 5,073 → 4,587 ↓ | 3,691 → 3,267 · |
| parse / nested arrays | 4,422 → 4,304 · | 3,664 → 2,335 ↓ |
| parse / Unicode | 3,659 → 2,904 ↓ | 3,693 → 2,791 ↓ |
| parse / repeated conflicts | 3,237 → 2,219 ↓ | 2,795 → 1,357 ↓ |
| parse / strict limits | 4,556 → 4,354 · | 3,958 → 2,500 ↓ |
| stringify / short flat | 685 → 547 ↓ | 430 → 309 ↓ |
| stringify / 20 fields | 4,738 → 2,168 ↓ | 2,228 → 1,041 ↓ |
| stringify / nested arrays | 2,524 → 1,952 ↓ | 2,242 → 1,333 ↓ |
| stringify / Unicode | 7,097 → 2,962 ↓ | 9,402 → 3,157 ↓ |
| stringify / WHATWG | 13,496 → 9,705 ↓ | 13,165 → 6,189 ↓ |
| stringify / lone surrogates | 375 → 429 ↑ | 276 → 353 ↑ |
| stringify / 100 objects | 111,644 → 89,547 ↓ | 98,269 → 65,304 ↓ |
| stringify / comma array | 3,942 → 4,412 · | 2,505 → 2,528 · |

Serializing Unicode text and flat objects takes less time on both runtimes. Repairing isolated surrogates costs an additional 54 ns on Node and 77 ns on Bun. Comma-array results fall within the control spread.

[Workloads](compare.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
