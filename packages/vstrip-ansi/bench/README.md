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
| Node 24: plain build message | 20 | 21 | +6.4% | No established difference |
| Node 24: short color | 102 | 150 | +49.7% | Higher beyond controls |
| Node 24: colored lines | 2187 | 2347 | +7.3% | Higher beyond controls |
| Node 24: hyperlinks | 840 | 900 | +7.4% | Higher beyond controls |
| Node 24: colon colors | 804 | 900 | +12.4% | Higher beyond controls |
| Node 24: unterminated title | 50606 | 5674 | -88.8% | Lower beyond controls |
| Bun 1.4.4: plain build message | 16 | 17 | +3.3% | No established difference |
| Bun 1.4.4: short color | 67 | 81 | +22.2% | Higher beyond controls |
| Bun 1.4.4: colored lines | 1411 | 1215 | -13.8% | Lower beyond controls |
| Bun 1.4.4: hyperlinks | 563 | 522 | -7.2% | No established difference |
| Bun 1.4.4: colon colors | 564 | 529 | -7.8% | No established difference |
| Bun 1.4.4: unterminated title | 31888 | 1325 | -95.8% | Lower beyond controls |

The earlier implementation tried a CSI-only replacement, then scanned hyperlinks
again one control at a time. Complete OSC 8 links now share the replacement pass
with CSI. Cancellation, nested introducers and incomplete sequences still fall
back to scanning the original text, preserving visible text and C1 correctness.

With the identical rotating twelve-link corpus, VPM drops from 2,368 to 900 ns on
Node and from 1,941 to 522 ns on Bun (prior raw runs are in commit 030b45c2).
Node retains 7.4% hyperlink overhead, about 60 ns; Bun's difference is not
established beyond controls. This removes the earlier 2.8–3.5× regression.
Short colors retain overhead, and the combined pattern adds 7–12% on Node's
dense/colon color cases. Bun dense colors and both malformed-title cases improve;
the noisy Bun colon result does not establish a difference. These tradeoffs are
reported rather than presenting the change as universally faster.
