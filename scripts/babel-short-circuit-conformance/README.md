# Babel short-circuit transforms

The checks exercise Babel plugins installed through jscodeshift tooling. VentiMath also uses syntax like this in application code. Its ordinary Vite build can follow a different path.

Install the comparison fixtures from the workspace root.

```sh
npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts
npm --prefix scripts/babel-syntax-conformance ci --ignore-scripts --legacy-peer-deps
npm --prefix scripts/babel-short-circuit-conformance ci --ignore-scripts --legacy-peer-deps
```

Both sides use the same Babel 7.29.0 host. The fixture binds that host to the pinned 7.29.7 transform plugins. Tests compare observable values, exception types and the order of side effects with native JavaScript on each runtime. They reparse generated code, check for residual syntax and require source mappings. Only authored examples are executed. Benchmarks time Babel transformation and generation on a pre-parsed input with normal AST cloning enabled.

## Optional

Run `node scripts/babel-short-circuit-conformance/optional.cjs` and repeat with Bun. The matrix covers computed keys, spreads, deletion, defaults, indirect eval, generators, private fields, typed wrappers, and method receivers.

The control differs from native execution on four additional probes. A method's own `call` or `bind` intercepts the generated dispatch, a grouped tag loses its receiver, and a grouped non-callable member throws before the argument runs. Each probe requires VPM to match native behavior and checks that the difference still exists in the control.

## Nullish

Run `node scripts/babel-short-circuit-conformance/nullish.cjs` and repeat with Bun. Check falsy values, computed reads, fallback order, default parameters, classes, generators and typed expressions. In an isolated context where the global `Map` is a getter, the 7.29.7 control reads it three times. The test requires the native single read from VPM.

The combined matrix runs both plugins in both orders and compares results with native JavaScript and the control pair. Packed checks install the optional transform as a test sibling. The nullish package has no runtime dependency on it.
