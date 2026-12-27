# Inquirer declaration benchmarks

TypeScript 7.1.0-beta compiled the [same prompt consumer](../../test/consumer.mts) with @inquirer/type 3.0.10 and vinquirer-type 3.0.10. The test uses Inquirer core 10.3.2 and confirm 5.1.21. Both inputs first passed a check of the compiler's resolved files.

| Compiler settings | Upstream ms | VPM ms | Paired change | Largest A/A spread | Evidence |
| --- | ---: | ---: | ---: | ---: | --- |
| Bundler, app checking flags | 150.0 | 142.9 | -3.3% | 33.6% | Inconclusive |
| Bundler, strict | 198.7 | 186.3 | 0.4% | 9.7% | Inconclusive |
| NodeNext, strict ESM and CommonJS | 190.3 | 184.8 | -2.0% | 7.5% | Inconclusive |

The application settings disable strict mode and skip library checks. Strict modes check the declarations too. NodeNext runs both module formats. Only the VPM configuration redirects the type import.

Times are median wall milliseconds including compiler startup. After warming each side, eight fresh process pairs alternate order in balanced groups, interleaved with four upstream-only control pairs. Paired change is the median percentage change across the eight comparisons. A direction is reported only if every comparison exceeds the largest control difference in that direction. Small changes in these short compilations can be noise.

These measurements cover a prompt fixture. There is no runtime code or whole-site timing claim. [Raw samples and source hashes](samples.json) include file counts, check times and type instantiations. A is upstream and B is VPM.

After [installing the controls](../../../../scripts/terminal-layout-conformance#prompt-types), run `node packages/vinquirer-type/bench/compare.cjs` from the repository root.
