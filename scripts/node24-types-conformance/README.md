# Node 24 web type checks

The [Node 24 web profile](../../packages/vundici-types/node24/) supplies the
web types imported by `@types/node@24.19.5`. Its target is a project whose
only reference to `undici-types` comes from Node. Direct users of Undici's
HTTP clients, mocks, or dispatchers should keep their current provider.

Run from the repository root with the workspace compiler installed.

```sh
npm --prefix scripts/node24-types-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/node24-types-conformance/check.cjs
node scripts/node24-types-conformance/archives.cjs
node scripts/node24-types-conformance/measure.cjs
```

Each side gets an isolated copy of the same Node declarations. The fixture
checks both NodeNext and bundler resolution, with and without browser types.
The compiler must resolve the selected entry and diagnose invalid web API
calls. A deliberately missing provider must fail the consumer checks even
with `skipLibCheck`. The archive checks install the packed candidate via the
`undici-types` resolver key, discard the install and repeat from the unchanged
lockfile with npm and Bun. The [benchmark](../../packages/vundici-types/node24/bench/)
uses balanced pairs and an unchanged reference as a noise control.

## Application trial

Removing `node` from the site's and Functions' explicit type lists still
loaded 66 Node declaration files and 43 Undici files through other imports.
With Node declarations actually unavailable, the site produced 55 errors in
20 files and Functions produced 392 errors in 119 files. Node built-ins,
buffers and process APIs still need declarations. With only the Undici
provider absent, both projects skipped library checking and missed the
broken imports.

Keeping the Node declarations and substituting the web profile loaded one
web declaration file in each project. The site and Functions builds passed
with the released `vbun-types@1.5.0`. The Functions test fixture also needed
its discovery helper copied. All 210 Functions test files and 11 targeted
site files passed. A separate SMTP trial used the post-release Bun process
types and passed its typecheck and 129 tests. The same checks passed on
[the published pair](../../docs/INSTALLATION.md#bun-test-declarations).
