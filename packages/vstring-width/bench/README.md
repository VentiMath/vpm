# String width measurements

Balanced isolated-process comparisons on Node 24 and Bun 1.4.4: four pairs, two
identical-source controls, validation and warmup outside sampling. Raw samples,
source hashes, order effects and noise are retained in `results/`. Each worker
times one implementation. Times are ns per function call; these are not
application-wide speed claims.

| Runtime / case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: ASCII help | 74 | 71 | -3.4% | No established difference |
| Node 24: CJK help | 332 | 123 | -62.6% | Lower beyond controls |
| Node 24: combining and emoji | 6576 | 6753 | +2.4% | No established difference |
| Node 24: colored help | 163 | 187 | +16.0% | Higher beyond controls |
| Node 24: hyperlinks | 1014 | 1012 | +0.5% | No established difference |
| Node 24: long Unicode | 583932 | 623285 | +7.2% | Higher beyond controls |
| Bun 1.4.4: ASCII help | 61 | 66 | +8.2% | Higher beyond controls |
| Bun 1.4.4: CJK help | 218 | 99 | -54.4% | Lower beyond controls |
| Bun 1.4.4: combining and emoji | 2510 | 2558 | +0.2% | No established difference |
| Bun 1.4.4: colored help | 97 | 118 | +20.6% | Higher beyond controls |
| Bun 1.4.4: hyperlinks | 655 | 651 | -0.5% | No established difference |
| Bun 1.4.4: long Unicode | 42269 | 41589 | -1.7% | No established difference |

The control is string-width 9.0.0 with its lockfile-pinned dependencies. Every
measured input has the same output; C1-only correctness fixes are checked separately.
CJK measurement improves on both runtimes. Short ANSI-colored messages retain
stripping overhead; other apparent gains/regressions must be read with the
per-pair evidence above. The Unicode path uses native segmentation and an owned
single-cluster inspection, without result memoization or corpus-specific caching.
