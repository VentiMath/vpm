# vmobile-detect measurements

Each cell shows mobile-detect 1.4.5 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| Desktop | 8,058 → 406 ↓ | 14,864 → 246 ↓ |
| iPhone | 4,995 → 43 ↓ | 6,011 → 47 ↓ |
| Android tablet | 17,196 → 279 ↓ | 19,290 → 233 ↓ |
| Feature phone | 4,489 → 338 ↓ | 11,051 → 345 ↓ |

Each sample constructs a detector and checks the truth value of mobile(). The application evaluates this once per module load. VPM omits the upstream model lookup and other APIs. These microbenchmarks do not measure scroll performance.

[Workloads](compare.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
