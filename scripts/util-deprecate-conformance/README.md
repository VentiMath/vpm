# Frontend warning checks

The main stylesheet loads Tailwind Typography 0.5.16. The Help Center
and documentation use `prose`, `prose-sm` and `dark:prose-invert`.
PostCSS Selector Parser 6.0.10 registers 35 warning wrappers during
compilation. This is a frontend build dependency.

The contract runs the unmodified caller in separate processes, substituting
only the warning function in the module cache. It compares registration
messages in order and the complete generated CSS. Both the application
version and Typography 0.5.20 use Tailwind CSS 4.1.4 in this check.

```sh
npm --prefix scripts/util-deprecate-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vutil-deprecate/test/*.test.cjs
bun test packages/vutil-deprecate/test/*.test.cjs
node scripts/util-deprecate-conformance/contract.cjs
bun scripts/util-deprecate-conformance/contract.cjs
node scripts/util-deprecate-conformance/archives.cjs
```

Set `VPM_STYLES_ROOT` to an installed application checkout when running
the archive check to compile its `src/styles/index.css` with the same
prose candidates. At revision `70f97bab` all 43,815 CSS bytes matched.
This check targets the stylesheet with a fixed class list.

The packed checks use fresh and locked npm and Bun installs, both module
formats, strict types and an offline Chrome page. Chrome compares seven
scenarios with the application’s `global` binding and tests an unshimmed
browser too. Without the binding the comparison package ignores storage
preferences. VPM reads them in either environment.

Run the [isolated benchmarks](../../packages/vutil-deprecate/bench/results/README.md)
with `node packages/vutil-deprecate/bench/compare.cjs` or the equivalent
Bun command. The registration case uses the same native implementation on
both sides. Browser module measurements exclude I/O and browser startup.
