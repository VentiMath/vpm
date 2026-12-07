# escape-html verification

The pinned original 1.0.3 release has **no upstream test suite**.
[fixture.json](fixture.json) records the source revision, archive SHA-256 and
scope of the comparison. The package's test-only executable fixture is
byte-identical to `index.js` from that original archive and is excluded from packs.

```sh
node --test packages/vescape-html/test/escape.test.cjs
bun test packages/vescape-html/test/escape.test.cjs
node scripts/integration.cjs
bun scripts/integration.cjs
node scripts/express-conformance/archives.cjs
```

The 19 tests cover the full UTF-16 code-unit range, generated strings, coercion,
reentrant conversion and long sparse/dense inputs, using both upstream and an
independent per-character oracle. `VPM_ESCAPE_HTML_ENTRY` chooses an installed
package directory; the archive gate uses it to check actual packed code.
[verification.json](verification.json) records runtimes, callers and measurements.
