# String width measurements after CLI integration

Balanced isolated-process comparisons on Node 24 and Bun 1.4.4: four pairs, two
identical-source controls, validation and warmup outside sampling. Raw samples,
source hashes, order effects and noise are retained in `results/`. Each worker
times one implementation. Times are ns per function call; these are not
application-wide speed claims.

| Runtime / case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: ASCII help | 73 | 71 | -2.5% | No established difference |
| Node 24: CJK help | 322 | 120 | -62.7% | Lower beyond controls |
| Node 24: combining and emoji | 6215 | 6360 | +1.7% | No established difference |
| Node 24: colored help | 160 | 182 | +14.2% | Higher beyond controls |
| Node 24: hyperlinks | 992 | 979 | -1.4% | No established difference |
| Node 24: long Unicode | 574306 | 603650 | +5.1% | No established difference |
| Bun 1.4.4: ASCII help | 59 | 63 | +6.1% | Higher beyond controls |
| Bun 1.4.4: CJK help | 212 | 93 | -55.3% | Lower beyond controls |
| Bun 1.4.4: combining and emoji | 2380 | 2427 | +2.4% | No established difference |
| Bun 1.4.4: colored help | 93 | 115 | +23.3% | Higher beyond controls |
| Bun 1.4.4: hyperlinks | 629 | 626 | -0.6% | No established difference |
| Bun 1.4.4: long Unicode | 41857 | 39915 | -2.4% | No established difference |

The control is string-width 9.0.0. The integration measurements refresh hashes
for the shared stripping scanner; the full public-width acceptance remains
unchanged. CJK help is faster; short colored strings retain stripping overhead.
Mixed Unicode results with inconsistent pairs are not established speed claims.
