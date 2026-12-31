# vbun-types

TypeScript declarations for VentiMath’s frontend tests on Bun 1.5.0. Keep importing helpers from `bun:test`. Install this package as a development dependency and replace the `bun` entry in `compilerOptions.types` with `vbun-types`. List `node` separately for Node APIs. Remove `@types/bun` and `bun-types` from that project to avoid merging two declarations of the same module.

Mocks preserve argument tuples and asynchronous results. Tests can spy on optional methods, use table-driven cases, override modules, set the clock and register DOM assertions through the open `Matchers<T>` interface. The shared importer helpers also use `Bun.argv`, `import.meta.dir` and `import.meta.main`. The declaration references the ES2024 promise library for `Promise.withResolvers`.

This package provides no JavaScript. Servers, subprocesses, file APIs, other Bun modules and the full Jest API are outside its scope.

[Consumer checks](../../scripts/build-types-conformance#vbun-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
