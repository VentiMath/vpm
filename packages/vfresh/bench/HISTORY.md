# Historical benchmark

Superseded shared-process October 2026 measurements.

 on October 26, 2026. Cells are **fresh / vfresh**, median nanoseconds
per call across seven alternating samples of 50,000 calls after warmup. Boolean
results are consumed. These measurements exclude HTTP I/O and application routing.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Single matching tag | 40 / 39 | 28 / 25 |
| 32 tags, last matches | 1,358 / 1,103 | 968 / 1,176 |
| 32 tags, no match | 1,563 / 1,536 | 892 / 1,187 |
| Cache-Control no-cache | 27 / 44 | 34 / 37 |
| Modified-since | 366 / 381 | 318 / 319 |

Single tags and dates were close. The matching-list case improved on Node, while
**long lists were 21–33% slower on Bun**. The no-cache case was about 1.6 times
upstream's time on Node, an increase of roughly 17 ns per call. Correct parsing
does not imply a universal speedup; results vary by runtime and run.
