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

## vthree-types

Run `node scripts/build-types-conformance/check.cjs vthree-types` and `node scripts/build-types-conformance/measure.cjs vthree-types`.

The [scene consumer](../../packages/vthree-types/test/consumer.mts) compiles against @types/three 0.184.1 and the independent declarations, then runs on Node and Bun with Three.js 0.184.0. It checks bounding boxes, instance matrices, ray hits, geometry merging, disposal and the three example imports. The candidate resolves the runtime without the registry declarations. The compiler measurement counts the bytes of all declaration files in each package.

On that runtime, merging indexed and non-indexed geometry returns null. The reference declares an unconditional geometry. A [packed consumer](../../packages/vthree-types/test/trees.cjs) requires a diagnostic for dereferencing that result without a guard. The runtime test also asserts the null return. The WebGL setup is typechecked only.

### Combined frontend check

An isolated Bun 1.5.0 install replaced the Bun forwarding package and Three.js declarations with both local archives. The project’s type list named `node`, `vbun-types` and `vthree-types`. No runtime import changed. A second install from the frozen lockfile passed TypeScript 7.1.2 checking. The file list shrank from 5,056 to 4,591, and the root lockfile from 777 to 770 package records. Neither upstream declaration set appeared in the new compiler file list.

All 181 tests in the 25 files directly importing Three.js passed. Of three additional test files covering Bun mocks and parameterized tests, two passed. The third had two accessible link name assertions that also failed in the unmodified control.

### Functions project

In an isolated Functions install with the VPM host and Stripe candidates,
replace the development dependency on `bun-types` with the `vbun-types`
archive and `@types/node` 24.19.5. Set `compilerOptions.types` to
`["vbun-types", "node"]` and leave test imports unchanged. Both a fresh
archive install and the frozen lock resolved with Bun 1.5.0. TypeScript 7.1.2
checked the project, the build loaded all 73 functions, and all 210 test
files passed. The [fixture](../../packages/vbun-types/test/consumer.mts)
checks primitive matcher arguments, negation and asynchronous values.

The web project uses an explicit library list. A second compile selects
ES2020, DOM, DOM.Iterable and ScriptHost. It checks `.at()` on arrays and
strings, including the last mock call. The strict comparison also covers
conditional registration for platform-specific shutdown tests, rejects
non-boolean conditions and requires callers to supply a test body.

With Node 24.19.5 declarations and the packed candidate at both installation
roots, the production web build and the server-backed reader test passed
with the Functions install detached. A separate Functions install passed
the runtime check and all 210 test files.

## Bun declaration releases

Pack the `vbun-types` family with `scripts/pack-app-release.cjs` and check
the output with `scripts/check-app-release.cjs`. The first release has one
development dependency. Revision 2 adds the Node 24 pin and a web override. Use `--published` on the check after release
to compare all public assets and install from the release URL.

The original [installed consumer](installed.cjs) compiles the same test cases with
the web and server library lists, without a Node type package in scope.
It checks both the first installation and a second one rebuilt from the
lockfile. This isolates the Bun declarations. Applications importing Node
APIs still need declarations for those APIs.

The [r2 check](../node24-types-conformance/installed.cjs) verifies the two
archives together. It checks the source file hashes under the actual import
names, compiles all three consumers with strict library checks and exercises
binary subprocess pipes under Bun.

## vmailparser-types

Run `npm --prefix scripts/build-types-conformance/mail ci --ignore-scripts`,
then `node scripts/build-types-conformance/check.cjs vmailparser-types` and
`node scripts/build-types-conformance/measure.cjs vmailparser-types`.

The [synthetic consumer](../../packages/vmailparser-types/test/consumer.mts) checks
`mailparser` 3.9.36 usage against `@types/mailparser` 3.9.0 and the VPM declarations.
The candidate sees only the Node type root. The original mail declarations
are absent even during packed install checks. [Scope](../../packages/vmailparser-types/)
and [compiler measurements](../../packages/vmailparser-types/bench/).

With the public Bun r2 pair, replacing the mailparser declarations reduced
the SMTP lock from 207 records to 205. TypeScript 7.1.2 and all 129 tests
passed in isolation with the original JavaScript runtime. The suite includes
group replies, missing bodies, binary attachments and inline content IDs.

## vsmtp-server-types

Run `npm --prefix scripts/build-types-conformance/mail ci --ignore-scripts`,
then `node scripts/build-types-conformance/check.cjs vsmtp-server-types` and
`node scripts/build-types-conformance/measure.cjs vsmtp-server-types`.

The [synthetic consumer](../../packages/vsmtp-server-types/test/consumer.mts) checks
`smtp-server` 3.19.17 usage against `@types/smtp-server` 3.5.13 and the VPM declarations.
The candidate sees only the Node type root. The original mail declarations
are absent even during packed install checks. [Scope](../../packages/vsmtp-server-types/)
and [compiler measurements](../../packages/vsmtp-server-types/bench/).

Replacing both mail declaration packages left 204 records in the isolated
SMTP lock. None of the three upstream mail type packages remained.
The production parser and SMTP runtimes stayed at their original versions.
TypeScript 7.1.2 and all 129 tests passed, including connection limits,
recipient validation, oversized DATA and a stream error followed by end.
