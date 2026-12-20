# vfirebase-auth-types compiler measurements

TypeScript 7.1.0-beta checked the same positive consumer calls against VentiMath's @firebase/auth-types 0.13.0 and vfirebase-auth-types 0.13.2.

| Mode | npm ms | VPM ms | npm files | VPM files | Max control gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| App settings | 80.3 | 81.3 | 102 | 99 | 13.0% |
| Strict | 204.6 | 203.8 | 102 | 99 | 0.8% |

App settings skip library checks. Strict mode checks declarations too. Both use bundler resolution. Medians include compiler startup in four fresh-process pairs with alternating order after warmup. Two npm versus npm pairs estimate timing noise. File counts include standard libraries.

These are isolated checks of the supported API. Timings do not predict full application builds or runtime speed. See [all samples](samples.json).

Install both [comparison fixtures](../../../scripts/firebase-client-conformance), then run `node packages/vfirebase-auth-types/bench/run.cjs` from the repository root.
