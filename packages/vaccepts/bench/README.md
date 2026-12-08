# vaccepts benchmarks

Node 24.22.1 and Bun 1.4.4, December 7, 2026. Fresh-process measurements use
four balanced AB/BA comparison pairs, two identical-source control pairs, equal
paired iteration counts, twelve untrimmed rounds and result validation outside
timing. No concurrent VPM benchmark or test suite was running.

| Case | Node upstream → VPM, ns | Bun upstream → VPM, ns |
| --- | ---: | ---: |
| extensions | 1,224 → 1,102 | 1,240 → 1,009 |
| explicit media | 1,051 → 1,067 | 1,018 → 1,002 |
| absent Accept | 18 → 218 | 12 → 196 |
| quoted profile | 1,455 → 1,699 | 1,733 → 1,644 |
| encodings | 513 → 750 | 444 → 761 |
| languages | 758 → 796 | 804 → 758 |
| charsets | 403 → 762 | 473 → 741 |

Extension selection takes 10% less time on Node. Bun’s apparent extension gain
is within the identical-source control spread, so is not established. The absent
Accept case intentionally validates MIME offers: 18 → 218 ns on Node and
12 → 196 ns on Bun, versus upstream returning the first offer unchecked.
Charset/encoding cases still take 47–89% longer on Node and 51–73% on Bun;
Node quoted-profile selection takes 16% longer. No universal speedup is claimed.

[Node samples](node24.json) and [Bun samples](bun.json) contain source hashes,
all process medians and control spread. Earlier mixed-process numbers are
superseded. These measurements do not predict application throughput.
