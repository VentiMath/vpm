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

## Pure

Run `node scripts/babel-expression-conformance/pure.cjs` and repeat with Bun. The tests compare comments on calls and constructors and exercise actual Babel traversal paths. After removal, the control adds a leading comment to the stale path object. VPM leaves that object alone. The remaining syntax trees are identical.

The main comparison uses the 7.29.7 annotation helper and TypeScript transform. A second integration uses the 7.29.20 class-feature caller from the Babel plugin fixture. Both compare generated code and source mappings and count helper invocations. The examples cover enum initialization, private field storage and effectful calls that must remain unmarked.

The Bun check also bundles an annotated unused call in memory and runs the resulting code. It verifies that the call is removed while the argument's side effect and the next unmarked call both run in order.
