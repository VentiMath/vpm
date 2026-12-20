# vfirebase-firestore-types compiler measurements

TypeScript 7.1.0-beta checked the same positive consumer calls against VentiMath's @firebase/firestore-types 3.0.3 and vfirebase-firestore-types 3.0.5.

| Mode | npm ms | VPM ms | npm files | VPM files | Max control gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| App settings | 77.0 | 79.7 | 99 | 99 | 1.6% |
| Strict | 200.5 | 201.2 | 99 | 99 | 2.0% |

App settings skip library checks. Strict mode checks declarations too. Both use bundler resolution. Medians include compiler startup in four fresh-process pairs with alternating order after warmup. Two npm versus npm pairs estimate timing noise. File counts include standard libraries.

These are isolated checks of the supported API. Timings do not predict full application builds or runtime speed. See [all samples](samples.json).

Install both [comparison fixtures](../../../scripts/firebase-client-conformance), then run `node packages/vfirebase-firestore-types/bench/run.cjs` from the repository root.
