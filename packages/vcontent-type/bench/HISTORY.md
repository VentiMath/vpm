# Historical measurements

These October 2026 measurements describe the earlier derived implementation and
shared-process harness. They are not evidence for the current independent runtime.
The current isolated records are in [results](results).

One sequential local run on Node 24.22.1 and Bun 1.4.0 (2026-10-26), in
nanoseconds per call, **content-type 2.1.0 → VPM**:

| Case | Node | Bun |
| --- | ---: | ---: |
| Type only | 73 → 96 | 194 → 53 |
| Charset | 197 → 274 | 449 → 234 |
| Mixed case | 347 → 446 | 732 → 394 |
| `parameters: false` | 92 → 117 | 218 → 105 |
| Short quoted parameter | 419 → 460 | 987 → 391 |
| 4 KiB quoted value | 23,803 → 500 | 31,857 → 583 |
| Escaped quoted value | 3,992 → 3,936 | 4,568 → 5,134 |
| Duplicate 4 KiB quoted value | 23,115 → 621 | 108,236 → 734 |
| Accept item | 293 → 477 | 341 → 281 |
| Format type | 38 → 37 | 28 → 28 |
| Format charset | 132 → 128 | 79 → 73 |
| Format quoted value | 512 → 298 | 293 → 176 |

Short Node parsing cases took **10–63% longer**; the escaped-value case on Bun
took **12% longer**. Long unescaped quoted values benefited substantially from
native searches. Quoted-value formatting took about **40–42% less time** on both
runtimes. These results establish no general application speedup.

The separate **3.1.1** comparison avoids attributing improvements already made
upstream to VPM. Ratios below are VPM time / upstream time; below 1 is faster:

| Case | Node | Bun |
| --- | ---: | ---: |
| Type only | 1.62 | 0.37 |
| Charset | 1.45 | 0.57 |
| Mixed case | 1.33 | 0.45 |
| `parameters: false` | 2.06 | 0.76 |
| Short quoted parameter | 1.45 | 0.47 |
| 4 KiB quoted value | 0.05 | 0.08 |
| Escaped quoted value | 0.97 | 1.28 |
| Duplicate 4 KiB quoted value | 0.06 | 0.02 |
| Accept item | 1.60 | 1.31 |
| Format type | 0.88 | 0.23 |
| Format charset | 1.16 | 0.61 |
| Format quoted value | 1.07 | 0.79 |

Against 3.1.1, short Node parsing remained **33–106% slower**. Bun's escaped-value
and Accept cases were **28–31% slower**, despite improvements in its other cases.
The isolated dictionaries and explicit input contract are correctness changes;
the tables report their combined cost with the other implementation changes.
