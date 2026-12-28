# Babel module helpers

From the workspace root run `npm --prefix scripts/babel-modules-conformance ci --ignore-scripts`. The test fixture pins Babel core 7.29.0, the CommonJS transform at 7.29.7 and both module helper versions present in the tooling graph. None of these controls ship with the packages.

## Imports

Run `node scripts/babel-modules-conformance/imports.cjs` and repeat with Bun. The 160 cases compare generated output or rejection across scripts, modules, import forms, interop modes, placement and name collisions. Extra cases check type-only imports, live call context and two control differences. The controls can emit an unquoted name with punctuation or add a named binding to an attributed JSON import. The VPM outputs are reparsed.

The benchmarks include Babel parsing, insertion and generation. They measure a transformation workload rather than page execution.

## Transforms

Run `node scripts/babel-modules-conformance/transforms.cjs` and repeat with Bun. The CommonJS plugin is loaded with each helper through its main entry, lazy loading and dynamic import paths. The TypeScript cases also need `npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts`.

The 228 execution comparisons observe values and export keys before and after mutation, dependency load order, function receivers and lazy evaluation. Separate checks exercise erased type references, JSX tags and dynamic import scheduling. Only authored examples are executed. A regression probe confirms that a local declaration named `Object` causes both controls to fail while initializing the module header.

The benchmarks time the CommonJS transformation including parsing and generation with source maps. Output is executed and checked outside the timed region. Property descriptor equivalence is outside the comparison.

## CommonJS plugin

Install the TypeScript preset fixture with `npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts` in addition to the controls above. Run `node scripts/babel-modules-conformance/plugin.cjs` and repeat with Bun.

The independent plugin and the module helper share an execution suite. For the plugin, 228 comparisons use the 7.29.7 and 7.29.17 CommonJS controls, with further checks for TypeScript, JSX, dynamic imports, retry timing, hook isolation and `.cts` files passed through the TypeScript preset. A separate regression checks that a side-effect import paired with a lazy named import runs eagerly. Both controls skip initialization until the binding is read.

A local VentiMath source check stripped types, compiled and reparsed 2,751 modules with the 7.29.7 control and VPM. Literal require order and statically named exports agreed in all of them. This checks emitted structure only. The public fixtures exercise behavior on synthetic inputs. The benchmark times complete small Babel transforms including source maps.
