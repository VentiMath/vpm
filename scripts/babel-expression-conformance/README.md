# Babel expression checks

Run these commands at the workspace root to install the pinned comparison tools.

```sh
npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts
npm --prefix scripts/babel-syntax-conformance ci --ignore-scripts --legacy-peer-deps
npm --prefix scripts/babel-expression-conformance ci --ignore-scripts --legacy-peer-deps
```

Both sides run the same Babel 7.29.0 core and 7.29.7 transform code. The harness substitutes the selected helper in an installed transform and checks that the transform calls it. Controls come from this directory's lockfile. The packages ship independently of those test dependencies.

## Wrappers

Run `node scripts/babel-expression-conformance/wrappers.cjs` and repeat with Bun. Compare every node kind known to the pinned types package, all 9,331 wrapper chains through depth five and real paths from typed and Flow expressions. The caller tests compare code and source mappings for 20 optional chain and TypeScript enum examples.

These transforms occur in jscodeshift tooling. Tools that parse a source file directly can use their own wrapper logic. No application call sites are switched by these tests.
