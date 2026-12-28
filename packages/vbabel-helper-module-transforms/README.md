# vbabel-helper-module-transforms

ES module preparation for the Babel 7 CommonJS plugin. This package works with the calling plugin's program path, scopes and helper hub. Its two dependencies are [VPM module imports](../vbabel-helper-module-imports) and the [identifier validator](../vbabel-helper-validator-identifier).

`rewriteModuleStatementsAndPrepareHeader` collects bindings and dependencies in source order, removes module declarations, rewrites uses of imports and returns module metadata and header statements. The caller inserts its own loads, applies `wrapInterop`, then appends `buildNamespaceInitStatements` for each dependency. The package also exports the module naming, top-level this, hoisting and dynamic import helpers used by the CommonJS plugin.

## Behavior and limits

- Local exports use enumerable getters. Aliases, updates and destructuring read the current binding. Default expressions capture their value once. Re-exports stay live unless the caller selects constant re-exports.
- The binding table is refreshed after earlier TypeScript and JSX transforms. A local binding called `Object` is renamed to protect the generated header.
- The getter descriptors differ from Babel's writable export properties. Consumers that patch exported values or inspect descriptors need separate checks. Invalid writes to imported bindings fail during transformation.
- Checks cover the CommonJS caller, including lazy loads and dynamic import hooks. Other module formats, cyclic initialization across packages and custom loader hooks are outside the verified scope. The host remains responsible for JSX lowering, import attributes and runtime support for module-only features such as `import.meta`.

[Caller checks](../../scripts/babel-modules-conformance#transforms) and [benchmarks](bench/results) cover transformation through the installed CommonJS plugin.
