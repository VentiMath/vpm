# vbun-types

TypeScript declarations for VentiMath’s frontend, Functions and SMTP tests on Bun 1.5.0. Keep importing helpers from `bun:test`. Install this package as a development dependency and replace the `bun` entry in `compilerOptions.types` with `vbun-types`. List `node` separately for Node APIs. Remove `@types/bun` and `bun-types` from that project to avoid merging two declarations of the same module.

Mocks preserve argument tuples and asynchronous results. Tests can skip platform-specific cases with `it.skipIf(condition)`, spy on optional methods, use table-driven cases, override modules, set the clock and register DOM assertions through the open `Matchers<T>` interface. The shared importer helpers also use `Bun.argv`, `import.meta.dir` and `import.meta.main`. The declaration references the ES2024 promise library for `Promise.withResolvers` and the ES2022 array and string libraries for `.at()` in projects with explicit ES2020 libraries. These references supply types only.

Functions can use `"types": ["vbun-types", "node"]` with a separate Node 24 declaration dependency. In the test project, replacing `bun-types` 1.3.5 exposed 13 uses of missing primitive matchers. With `toBeNumber()`, `toBeString()` and `toBeFalse()` declared, TypeScript 7.1.2 checked the project and all 210 test files passed. See the [isolated checks](../../scripts/build-types-conformance#functions-project).

The workspace also covers the SMTP tests and importer scripts that call
`Bun.sleep`, `Bun.gc` and `Bun.spawnSync`. The command form accepts byte
input and piped output. Its exit code can be null after a signal. With
Node declarations in scope the stdout and stderr types retain Buffer
methods. These additions are newer than the published 1.5.0 archive.

This package provides no JavaScript. Server listeners, other process
modes, file APIs, other Bun modules and the full Jest API are outside its scope.

[Consumer checks](../../scripts/build-types-conformance#vbun-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
