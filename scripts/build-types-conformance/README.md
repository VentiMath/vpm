# Build declaration checks

Run from the workspace root after installing the VPM workspace.

```sh
npm --prefix scripts/build-types-conformance ci --ignore-scripts
node scripts/build-types-conformance/check.cjs voxc-project-types
node scripts/build-types-conformance/measure.cjs voxc-project-types
```

The same consumer is compiled with the comparison package and the VPM declaration under TypeScript 7 using bundler and NodeNext resolution. Library checking is enabled for both. The compiler file list must contain the intended declaration and exclude any second copy of the reference package. Each npm and Bun archive is installed twice, first into an empty project and then from its lockfile with the previous installation removed.

The compiler benchmarks use separate processes in balanced order, with same-package controls. They include a second mode that skips library checking, which matches the application setting. The recorded numbers use the public fixtures. Application source is never required to run them.

## voxc-project-types

The [consumer](../../packages/voxc-project-types/test/consumer.mts) checks Rolldown 1.6.0 configuration, plugin parsing, sync and async parser results and visitor callbacks. Its utility declarations reference 175 distinct syntax types. The archive checks also ask Rolldown to parse six JavaScript, TS and TSX examples, then type-check the resulting trees against `Program`. The negative cases check invalid roots, missing arguments and incorrect name assumptions.

Separately, the VentiMath frontend check loaded 5,205 files with its original 0.164.0 dependency and again with the candidate. Both checks passed. Only the selected Oxc declarations appeared in each compiler file list.
