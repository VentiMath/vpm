# vfirebase-app-types compiler measurements

TypeScript 7.1.0-beta checked the same positive consumer calls against VentiMath's @firebase/app-types 0.9.3 and vfirebase-app-types 0.9.6.

| Mode | npm ms | VPM ms | npm files | VPM files | Max control gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| App settings | 75.0 | 74.2 | 107 | 99 | 1.9% |
| Strict | 194.8 | 196.1 | 107 | 99 | 0.3% |

App settings skip library checks. Strict mode checks declarations too. Both use bundler resolution. Medians include compiler startup in four fresh-process pairs with alternating order after warmup. Two npm versus npm pairs estimate timing noise. File counts include standard libraries.

These are isolated checks of the supported API. Timings do not predict full application builds or runtime speed. See [all samples](samples.json).

Install both [comparison fixtures](../../../scripts/firebase-client-conformance), then run `node packages/vfirebase-app-types/bench/run.cjs` from the repository root.
