# Stripping measurements

Compared with strip-ansi 7.2.0 plus ansi-regex 6.6.0, pinned in the comparison
fixture. Four balanced process pairs and two identical-source controls run
separately on Node 24 and Bun 1.4.4. One implementation is timed per process;
validation and warmup are outside sampling. Raw samples, source hashes and
control noise are retained. A difference is established only when it has the
same direction in every pair and exceeds the control spread.

Each case rotates through sixteen messages so the test does not reduce to
repeated stripping of one constant string. Every input has the same expected
output in both implementations.
C1-only cases that upstream handles incorrectly are correctness regressions,
not opportunities to compare unequal work. These are function-level timings,
not whole-application or build-time claims.

| Runtime / case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: plain build message | 20 | 21 | +6.0% | No established difference |
| Node 24: short color | 101 | 151 | +49.3% | Higher beyond controls |
| Node 24: colored lines | 2212 | 2239 | +1.0% | No established difference |
| Node 24: hyperlinks | 843 | 2368 | +180.9% | Higher beyond controls |
| Node 24: colon colors | 809 | 836 | +3.6% | No established difference |
| Node 24: unterminated title | 50847 | 11001 | -78.4% | Lower beyond controls |
| Bun 1.4.4: plain build message | 16 | 17 | +5.2% | Higher beyond controls |
| Bun 1.4.4: short color | 66 | 81 | +21.7% | Higher beyond controls |
| Bun 1.4.4: colored lines | 1390 | 1204 | -13.0% | Lower beyond controls |
| Bun 1.4.4: hyperlinks | 552 | 1941 | +250.7% | Higher beyond controls |
| Bun 1.4.4: colon colors | 556 | 506 | -9.1% | Lower beyond controls |
| Bun 1.4.4: unterminated title | 32098 | 7594 | -76.3% | Lower beyond controls |

The common CSI path keeps Node repeated-color/colon timings within control noise
and improves those cases on Bun. Long unterminated titles improve on both.
Short color calls retain approximately 50 ns overhead on Node and 15 ns on Bun.
The twelve-hyperlink case remains 2.8–3.5 times slower, about 1.4–1.5 microseconds
extra per invocation. These costs are retained explicitly; the package's purpose
is owned, consistent stripping, not a claim of universal speed superiority.
