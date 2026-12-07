# Historical vtype-is measurements

These October 26 shared-process measurements describe the earlier derived 2.x implementation. They do not describe the current independent implementation or establish current performance.

Sequential local measurements on Node 24.22.1 and Bun 1.4.0, 2026-10-26.
Median nanoseconds/call, seven alternating 50,000-call samples after warmup,
with equivalent results checked. The baseline uses unchanged pinned upstream
code and dependencies, including the same MIME database snapshot.

| Case | Node: upstream → VPM | Bun: upstream → VPM |
| --- | ---: | ---: |
| Extension matching | 489 → 374 | 527 → 289 |
| Exact matching | 303 → 342 | 322 → 265 |
| Wildcard matching | 213 → 217 | 200 → 148 |
| Suffix matching | 378 → 309 | 484 → 240 |
| Unmatched types | 484 → 394 | 490 → 261 |
| Invalid media type | 119 → 136 | 142 → 71 |
| Request matching | 415 → 414 | 470 → 284 |
| Body indicator | 18 → 41 | 17 → 21 |
| Standalone match | 85 → 128 | 41 → 57 |

Several common matching cases improve, particularly on Bun. Added validation
costs time: standalone `match()` takes 40–51% longer, and body detection takes
24–134% longer in this run. Node exact and invalid matching also take 13–15%
longer. These microbenchmarks do not establish an application speedup.
