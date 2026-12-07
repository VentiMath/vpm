# encodeurl acceptance

The original encodeurl 3.0.1 source archive and its SHA-256 are pinned in
[fixture.json](fixture.json). `run.cjs` extracts it into a disposable directory,
bridges Vitest's `describe`, `it.each` and `expect(...).toBe(...)` to Mocha and Node
strict assertions, and changes only the imported implementation. All 33 test
bodies and expectations remain unchanged, including the 10-million-character
inputs. No exclusions or reduced inputs. The exact published ESM file is the
upstream control.

```sh
npm --prefix scripts/encodeurl-conformance ci --ignore-scripts
node scripts/encodeurl-conformance/run.cjs --upstream
node scripts/encodeurl-conformance/run.cjs
bun scripts/encodeurl-conformance/run.cjs --upstream
bun scripts/encodeurl-conformance/run.cjs
```

`VPM_ENCODEURL_ENTRY` selects an installed package directory. The separate
[HTTP archive gate](../express-conformance/archives.cjs) verifies both named and
legacy entries, declarations and actual callers from fresh npm/Bun installs.
[verification.json](verification.json) records the complete validation.
