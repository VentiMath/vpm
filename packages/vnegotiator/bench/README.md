# vnegotiator benchmarks

Node 24.22.1 and Bun 1.4.4, December 7, 2026. Each implementation runs in a
fresh process: four balanced AB/BA pairs, two identical-source control pairs,
12 untrimmed rounds, equal paired iteration counts and result validation outside
timing. These are microbenchmarks, not application throughput.

| Case | Node upstream → VPM, ns | Bun upstream → VPM, ns |
| --- | ---: | ---: |
| media first | 1,051 → 1,011 | 973 → 933 |
| media short | 1,042 → 1,111 | 984 → 1,010 |
| media parameter | 1,656 → 1,880 | 1,636 → 1,656 |
| media 16x16 | 37,246 → 12,939 | 43,800 → 12,073 |
| media list | 807 → 1,183 | 566 → 1,219 |
| media absent | 478 → 329 | 490 → 385 |
| encodings | 669 → 1,168 | 640 → 1,154 |
| encoding preference | 478 → 819 | 441 → 1,007 |
| languages | 1,503 → 1,533 | 1,573 → 1,426 |
| charsets | 414 → 826 | 471 → 887 |

The 16×16 media case takes 66% less time on Node and 72% less on Bun.
Absent-header plural selection takes 31% and 21% less. Small-case costs remain:
Node charset listing is about twice upstream’s time, Bun media listing is 2.2×,
and preferred encodings are 2.3× on Bun. Validation, full range descriptions and
ranking allocations contribute overhead; no universal speedup is claimed.
Singular media and language differences are unestablished at the measured precision.

[Node raw samples](node24.json) and [Bun raw samples](bun.json) include all
source hashes, per-process comparisons and control spread. Older README timings
used a different harness and are not comparable.
