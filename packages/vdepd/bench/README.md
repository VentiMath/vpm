# vdepd measurements

December 14, 2026. Each cell gives the upstream median followed by the VPM median in nanoseconds per call. The reference is depd 2.0.0. Output goes to an in-memory sink. The harness keeps the library frame active on Bun to ensure a real trace is generated.

| Operation | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| factory | 3911 / 4203 ↑ | 2434 / 2706 ↑ |
| wrap function | 4192 / 3204 ↓ | 3573 / 2286 ↓ |
| wrap property | 5492 / 4068 | 2616 / 2519 |
| suppressed direct | 40 / 37 | 14 / 12 ↓ |
| suppressed function | 46 / 53 | 15 / 92 ↑ |
| suppressed get | 63 / 48 ↓ | 16 / 13 ↓ |
| suppressed set | 102 / 87 ↓ | 18 / 17 ↓ |
| repeat direct | 6081 / 5532 ↓ | 3465 / 2975 ↓ |
| repeat function | 6590 / 6534 | 2907 / 2742 |
| repeat get | 6703 / 5772 ↓ | 3793 / 3103 ↓ |
| factory + first event | 17011 / 18473 | 9721 / 9322 |
| factory + first stderr | 13172 / 11768 ↓ | 7185 / 6923 |
| factory + first trace | 13867 / 13238 | 7242 / 6768 ↓ |

An arrow marks lower (↓) or higher (↑) time in all four pairs beyond both 2% and the largest difference in two upstream control pairs. Unmarked comparisons were inconclusive. Each implementation runs in a separate process. The run order alternates and each worker retains twelve samples after warmup.

Express and Router call the direct form. Creating a deprecator costs more on both runtimes. The constructor-preserving Proxy remains expensive for suppressed function calls on Bun. Earlier JSON files use the previous shared-process harness.

[Node samples](node24-process.json) and [Bun samples](bun-process.json). Run these commands one at a time from the repository root.

~~~sh
OUTPUT=packages/vdepd/bench/node24-process.json node packages/vdepd/bench/compare.cjs
OUTPUT=packages/vdepd/bench/bun-process.json bun packages/vdepd/bench/compare.cjs
~~~
