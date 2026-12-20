# PartialDeep compiler cost

TypeScript 7.1.0-beta compiled 29 small files in fresh processes. Each file
applies a typed update to synthetic settings, navigation and label data.
The 27 root imports and two subpath imports mirror the site's mix.

| Type checking | type-fest 4.40.0 | vtype-fest | Files read | Type instantiations |
| --- | ---: | ---: | ---: | ---: |
| App flags, skip library checks | 74.2 ms | 67.7 ms | 287 → 125 | 31,606 → 26,421 |
| Strict, check all declarations | 268.1 ms | 74.1 ms | 287 → 125 | 294,409 → 33,988 |

Times are median end-to-end compiler wall times, including startup. The larger
difference in strict mode includes checking upstream's wider declaration set.
These are fixture results. The site skips library checking and a full site
build loads many other types.

Each configuration warms both inputs, then runs four cross-package pairs
in balanced order and two identical-source pairs. The largest same-source
wall time differences were 0.6% and 2.4% respectively. VPM took less time
in each of the four comparisons in both modes. In the [raw samples](samples.json),
A is the app's upstream pin and B is VPM. Both receive the same compiler
options, import names and source files.

After [installing the controls](../../../scripts/type-fest-conformance/README.md),
run `node packages/vtype-fest/bench/run.cjs` to regenerate the samples.
