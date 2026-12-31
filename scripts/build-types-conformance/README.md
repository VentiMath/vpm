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

## vcsstype

```sh
node scripts/build-types-conformance/check.cjs vcsstype
node scripts/build-types-conformance/measure.cjs vcsstype
```

The [consumer](../../packages/vcsstype/test/consumer.mts) checks React 19.3.0
declarations, VPM Emotion serialization and Material System props. Cases cover
score tables, grid layouts, icons, time and length units, CSS variables, pseudo
maps, fallback arrays, hyphenated names and spelling errors.

A source scan found 454 JSX style attributes, including 370 direct object
literals or asserted object literals. The [value check](../../packages/vcsstype/test/values.cjs)
uses the 61 distinct identifier keys from those objects. It compares 26
assignments per property with csstype 3.2.4. All 1,586 decisions agree. This
sample excludes computed keys and properties introduced only by spreading
other objects.

Separately, TypeScript checked the VentiMath frontend with its current
csstype 3.2.3, with vcsstype alone and with both VPM declarations together.
Each compiler run loaded 5,205 files. The selected declarations replaced
the originals in the file list.

## vestree-types

Run `node scripts/build-types-conformance/check.cjs vestree-types` and `node scripts/build-types-conformance/measure.cjs vestree-types`.

The [consumer](../../packages/vestree-types/test/consumer.mts) loads Rollup plugin utilities 5.3.0, including the filter type used in the SVG plugin. It checks node locations, scope methods and binding patterns. The packed checks parse five binding forms with Rolldown and check the names and scopes returned by the unchanged plugin utilities. They also compile the resulting pattern objects against the installed types.

## vwebxr-types

Run `node scripts/build-types-conformance/check.cjs vwebxr-types` and `node scripts/build-types-conformance/measure.cjs vwebxr-types`.

The [consumer](../../packages/vwebxr-types/test/consumer.mts) loads the actual Three.js 0.184.1 declarations. An isolated type root switches Three's WebXR reference between the registry package and the candidate. The file list check rejects duplicate declarations. The tests check browser renderer types and require errors for invalid session modes, spaces, frame callbacks and hand joints. They require no display, GPU or headset.

## vbun-types

Install the separate reference with `npm --prefix scripts/build-types-conformance/bun ci --ignore-scripts`. Run `node scripts/build-types-conformance/check.cjs vbun-types` and `node scripts/build-types-conformance/measure.cjs vbun-types`.

The [test consumer](../../packages/vbun-types/test/consumer.mts) checks typed mock results, spies, case tables, clock setup and promise assertions. It also requires diagnostics for invalid mock arguments, results, spy keys and matchers. Bun 1.5.0 declarations use Node 26 types in both compiler trials because the upstream TLS augmentations fail strict checking against the separate Node 24 fixture. Only the reference loads bun-types. Byte counts cover all declaration files shipped by each package.
