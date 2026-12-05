# Stripping measurements after shared layout scanning

Balanced isolated-process comparisons on Node 24 and Bun 1.4.4: four pairs, two
identical-source controls, validation and warmup outside sampling. Raw samples,
source hashes, order effects and noise are retained in `results/`. Each worker
times one implementation. Times are ns per function call; these are not
application-wide speed claims.

| Runtime / case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: plain build message | 20 | 18 | -10.7% | No established difference |
| Node 24: short color | 98 | 145 | +48.1% | Higher beyond controls |
| Node 24: colored lines | 2139 | 2232 | +4.5% | No established difference |
| Node 24: hyperlinks | 826 | 876 | +6.8% | Higher beyond controls |
| Node 24: colon colors | 792 | 870 | +10.4% | Higher beyond controls |
| Node 24: unterminated title | 49956 | 5447 | -89.1% | Lower beyond controls |
| Bun 1.4.4: plain build message | 16 | 17 | +4.8% | Higher beyond controls |
| Bun 1.4.4: short color | 66 | 80 | +22.6% | Higher beyond controls |
| Bun 1.4.4: colored lines | 1376 | 1187 | -13.1% | Lower beyond controls |
| Bun 1.4.4: hyperlinks | 551 | 514 | -6.3% | Lower beyond controls |
| Bun 1.4.4: colon colors | 551 | 507 | -8.8% | No established difference |
| Bun 1.4.4: unterminated title | 31275 | 1283 | -95.9% | Lower beyond controls |

The control is strip-ansi 7.2.0 with ansi-regex 6.6.0. Each case rotates sixteen
messages. Complete CSI/OSC8 replacement remains the fast path; the scanner is
now also used by lossless layout segmentation. The prior twelve-hyperlink
regression (2,368 ns Node / 1,941 ns Bun at 030b45c2) stays removed. Small Node
and short-color overhead remains explicit. C1-only fixes are not timed against
upstream's unequal output.
