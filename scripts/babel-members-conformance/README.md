# Babel property operations

Install the pinned Babel 7.29.7 helpers and class plugins with `npm --prefix scripts/babel-members-conformance ci --ignore-scripts`. The fixture uses Babel core 7.29.0. Only the helpers under test are substituted in the class-features package. The comparison dependencies stay in this fixture.

## Members

Run `node scripts/babel-members-conformance/members.cjs` and repeat with Bun. The fixtures evaluate original JavaScript, then compile and execute it through Babel's class properties and private methods plugins in default and loose modes. They compare returned values and logs for 182 cases. Additional checks use native behavior as the reference for two differences with the pinned control.

- In `item?.pick?.().#x` with a local constant, the control throws building an assignment with a missing left side. VPM tests each link in order. A present method receives the original object.
- In loose mode, a private tagged template with a side-effectful receiver can run that receiver twice in the control. VPM captures it once before the tag is invoked.

A separate local check used 54 VentiMath class-bearing files in both modes after TypeScript stripping. All 108 compiled results matched the original plugins in code and mapping strings. The member traversal ran ten times without invoking the operation handlers. The executable public cases above exercise those paths. The [benchmarks](../../packages/vbabel-helper-member-expression-to-functions/bench/results) include parsing, transformation and generation with source maps.

## Supers

Run `node scripts/babel-members-conformance/supers.cjs` and repeat with Bun. The same class plugins run with both VPM helpers connected. Tests compare 65 class transformations and 10 direct method cases against Babel and native execution. These include computed operations, receiver shadowing, private methods, lexical arrows and nested class boundaries. Accessor checks use the default compiler mode.

Additional checks cover the receiver of a super tagged template and the implicit parents of a class with no extends clause. They reproduce the upstream differences described in the [package notes](../../packages/vbabel-helper-replace-supers). A separate VentiMath source pass matched code and mapping strings in 108 class-file transformations. Ten super passes ran without a property requiring a home-object lookup, so the public test fixtures provide the operation coverage.

The [benchmarks](../../packages/vbabel-helper-replace-supers/bench/results) replace only the super helper in the compiler fixture. They measure complete class transformations including source maps.

## Features

Install the TypeScript control with `npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts` as well as the class fixtures above. Run `node scripts/babel-members-conformance/features.cjs` and repeat with Bun.

The comparison substitutes the shared class helper in the original class properties, private methods and TypeScript plugins. It checks 58 combinations of JavaScript, TypeScript and TSX and reruns the member and super suites. The default and loose modes exercise different field definitions. Side-effect counters and native execution cover four differences from Babel 7.29.7.

- Two instances trigger two conversions of an object-valued computed field key in the control. Native classes and VPM convert it once at definition time.
- An instance field reading `new.target` sees the constructor in the control. Native classes and VPM return undefined.
- Loose assignment to `__proto__` loses a numeric field in the control. VPM preserves the own field for literal and computed keys. Other computed assignments still invoke inherited setters in loose mode.
- A branch-local binding surrounding a call to `super()` can capture a field initializer in the control. VPM keeps the outer value.

A read-only source comparison covered 54 class-containing VentiMath files, including 259 class fields and 57 TypeScript parameter properties. Default and loose compilation matched the control's emitted JavaScript and mapping strings across all 108 runs. No application modules were executed. The [isolated benchmarks](../../packages/vbabel-helper-create-class-features-plugin/bench/results) include type removal, class transformation and source maps.

## Properties

After installing both fixture trees described under Features, run `node scripts/babel-members-conformance/properties.cjs` and repeat with Bun. The [VPM class properties plugin](../../packages/vbabel-plugin-transform-class-properties) runs the 58 class cases with VPM's shared helper throughout, then again with Babel's unchanged private methods and TypeScript plugins. Eight standalone transforms check private reads, static and instance fields, inherited setters and super calls. The control duplicates an existing classProperties parser flag. VPM adds only the missing flag.

The separate read-only VentiMath comparison matched emitted code and source-map mappings in all 108 transforms with the new plugin and helper together. The [benchmarks](../../packages/vbabel-plugin-transform-class-properties/bench/results) measure that combination on synthetic compiler inputs. They include TypeScript processing and source maps.

## Methods

With both fixture trees installed, run `node scripts/babel-members-conformance/methods.cjs` and repeat with Bun. The [private methods plugin](../../packages/vbabel-plugin-transform-private-methods) runs the 58 shared cases, 24 standalone comparisons and both orders of class plugin registration.

The pinned Babel transform emits a regular function for a detached ordinary private method. A script can then construct it with `new`, see a different name and receive a global object on a bare call. VPM extracts a strict class method instead. A separate probe checks a failed assignment on an unbranded receiver. Babel loose mode loses the right-hand side effect. VPM agrees with native execution.

Across 55 class-containing VentiMath files, code and source-map mappings matched in all 110 default and loose transformations. These show compatibility while the plugin is installed. The source sample had no private method declarations, so the [benchmarks](../../packages/vbabel-plugin-transform-private-methods/bench/results) separate ordinary typed class compilation from private method workloads.

## TypeScript

Install both fixture trees described under Features. Run `node scripts/babel-members-conformance/typescript.cjs` and repeat with Bun. The [TypeScript transform](../../packages/vbabel-plugin-transform-typescript) has 62 code and mapping comparisons plus four preset checks for TS, TSX, MTS and CTS. The 58 class cases run with both VPM and control class plugins. Additional checks compile a CommonJS consumer, reject unsupported runtime features and exercise two differences from Babel 7.29.7.

- When a constructor receives 1 and an inner binding named like the parameter has value 8 at the call to `super()`, the control assigns 8 to the parameter property. VPM assigns 1 in both the block and arrow examples.
- The control emits an empty script for a lone type star export or default-exported interface. VPM keeps `export {};` to preserve module scope.

A separate read-only comparison transformed all 2,672 TypeScript and TSX files under VentiMath's source and tools directories with the TSX and declaration flags selected by filename. Emitted JavaScript and source-map mapping strings matched the pinned transform for every file. With both VPM class plugins enabled, all 110 default and loose class-file transforms also matched. Application code was never executed. The public [compiler benchmarks](../../packages/vbabel-plugin-transform-typescript/bench/results) use synthetic sources and validate digests of code and mappings outside timing.
