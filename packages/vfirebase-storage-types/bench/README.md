# vfirebase-storage-types compiler measurements

TypeScript 7.1.0-beta checked the same positive consumer calls against VentiMath's @firebase/storage-types 0.8.3 and vfirebase-storage-types 0.8.5.

| Mode | npm ms | VPM ms | npm files | VPM files | Max control gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| App settings | 79.4 | 77.5 | 102 | 99 | 0.8% |
| Strict | 208.1 | 211.6 | 102 | 99 | 2.4% |

App settings skip library checks. Strict mode checks declarations too. Both use bundler resolution. Medians include compiler startup in four fresh-process pairs with alternating order after warmup. Two npm versus npm pairs estimate timing noise. File counts include standard libraries.

These are isolated checks of the supported API. Timings do not predict full application builds or runtime speed. See [all samples](samples.json).

Install both [comparison fixtures](../../../scripts/firebase-client-conformance), then run `node packages/vfirebase-storage-types/bench/run.cjs` from the repository root.
