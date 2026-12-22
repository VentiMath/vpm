# Testing Library comparisons

The dependencies in this directory are pinned comparison controls. None ship
inside the VPM packages. Use Node 24 and Bun 1.4.4 from the repository root.

```sh
npm --prefix scripts/testing-library-conformance ci --ignore-scripts --no-audit --no-fund
```

## Diagnostic colors

The site at `0016f83a` loads Testing Library DOM 10.4.1, pretty-format 27.5.1
and ansi-styles 5.2.0. The fixture bundles the unmodified caller twice.
One bundle uses its original style table. The other resolves the same import
to `vansi-styles` and checks the build inputs for accidental upstream code.
The cases compare highlighted and plain registration markup, truncation,
a custom palette, missing-button diagnostics and an invalid theme.

Direct checks compare the existing palette and the 7.0.0 public style pairs,
color groups, name arrays, control codes, 256 palette indices, 6,088 RGB
triples and 8,192 hex inputs. The package's own tests cover rejected channels.

```sh
node scripts/testing-library-conformance/ansi-contract.cjs
bun scripts/testing-library-conformance/ansi-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vansi-styles scripts/testing-library-conformance/ansi-contract.cjs
```

The archive check uses fresh offline npm and Bun installs and their frozen
lockfiles. Both runtimes run the tests and comparisons against the installed
package. TypeScript checks its CommonJS and ES module entry points.

[Benchmarks](../../packages/vansi-styles/bench/results) compare the site's
5.2.0 dependency with VPM. Each process resolves six theme keys and formats a
small registration form through the caller. The lookup cost is a small part
of the DOM operation. The first Node recording was sensitive to process order.
The [second recording](../../packages/vansi-styles/bench/results/node-recheck.json)
is retained alongside the first.
