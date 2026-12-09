# vcontent-disposition current upstream acceptance

Target: `content-disposition` **3.1.0**, verified npm baseline and official source archive.
[fixture.json](fixture.json) pins the commit and source archive SHA-256. The
runner checks the archive digest before extracting it into a temporary directory.

The test bridge replaces only Vitest imports and the implementation entry with
Mocha and Node assertions. Parameterized cases remain separate tests. Prototype
normalization preserves the upstream deep-equality semantics; snapshot output
uses the pinned pretty-format implementation. Temporary data is removed after
each run. No runtime from these fixtures is shipped in VPM.

**244/244** tests pass on Node 24.22.1 and Bun 1.4.4 for upstream and
VPM. No cases are skipped. Five expectations are changed by `adapt.cjs`: one private error message,
two explicit extended-parameter precedence cases and two duplicate-name
rejections. Parsing tests are unchanged. `--unadapted` exposes exactly those
five failures; they are documented differences, not hidden acceptance.


```sh
npm ci --prefix scripts/content-disposition-conformance
node scripts/content-disposition-conformance/run.cjs --upstream
node scripts/content-disposition-conformance/run.cjs
bun scripts/content-disposition-conformance/run.cjs --upstream
bun scripts/content-disposition-conformance/run.cjs
```

Set `OUTPUT` to retain the complete JSON report. Set
`VPM_CONTENT_DISPOSITION_ENTRY` to an installed package directory to
exercise the same tests against a packed consumer installation. Package checks
run both control and VPM suites. The HTTP archive gate additionally runs local
regressions, actual callers and the full Express acceptance suite on the archives.

The package [README](../../packages/vcontent-disposition/README.md) lists the supported API
and intentional VPM validation differences outside the upstream test corpus.
