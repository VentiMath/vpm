# Historical measurements

These earlier figures used a shared-process harness and are not current evidence.
The current isolated-process records are linked from the package README.

## Performance

From the repository root, pass an installed upstream package to compare the
complete dependency stacks:

```sh
node packages/vfinalhandler/bench/compare.cjs /path/to/node_modules/finalhandler
bun packages/vfinalhandler/bench/compare.cjs /path/to/node_modules/finalhandler
```

Without the path, the benchmark uses the pinned upstream handler with shared VPM
primitives. That default measures handler differences rather than the full stack.

One local full-stack run on October 26, 2026. Cells are **upstream / VPM**, median
nanoseconds per call over seven alternating samples of 50,000 calls after warmup.
Each call gets a fresh completed request and an in-memory response. Results are
consumed; socket I/O, request draining, and application routing are excluded.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Short 404 pathname | 1,052 / 1,397 | 925 / 1,102 |
| Long 404 pathname (8 KiB) | 31,748 / 13,016 | 39,920 / 20,099 |
| Production error | 719 / 816 | 742 / 867 |
| Development stack | 3,025 / 3,110 | 3,145 / 3,297 |
| HEAD error | 719 / 811 | 755 / 881 |

Long-path response generation was about 2–2.4 times faster. **Short 404s were
19–33% slower**, and ordinary production/HEAD errors were 13–17% slower in this
run. Development-stack results were close, with VPM 3–5% slower. The added checks
and existing short-path parsing tradeoff have costs. The main gains here are
correctness and response lifecycle handling; no throughput or latency improvement
for a real application is claimed. Measurements vary across runs and runtimes.

The upstream stack was `finalhandler` 2.1.1, `debug` 4.4.3, `ms` 2.1.3,
`encodeurl` 2.0.0, `escape-html` 1.0.3, `on-finished` 2.4.1, `ee-first` 1.1.1,
`parseurl` 1.3.3, and `statuses` 2.0.2.
