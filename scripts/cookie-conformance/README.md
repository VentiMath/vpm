# vcookie current upstream acceptance

Target: `cookie` **2.0.2**, verified npm baseline and official source archive.
[fixture.json](fixture.json) pins the commit and source archive SHA-256. The
runner checks the archive digest before extracting it into a temporary directory.

The test bridge replaces only Vitest imports and the implementation entry with
Mocha and Node assertions. Parameterized cases remain separate tests. Prototype
normalization preserves the upstream deep-equality semantics; snapshot output
uses the pinned pretty-format implementation. Temporary data is removed after
each run. No runtime from these fixtures is shipped in VPM.

**63,752/63,752** tests pass on Node 24.22.1 and Bun 1.4.4 for upstream and
VPM. No cases are skipped. All assertions and all 68 snapshot expectations are unchanged. The suite
includes 63,488 BMP character cases plus astral input coverage.


```sh
npm ci --prefix scripts/cookie-conformance
node scripts/cookie-conformance/run.cjs --upstream
node scripts/cookie-conformance/run.cjs
bun scripts/cookie-conformance/run.cjs --upstream
bun scripts/cookie-conformance/run.cjs
```

Set `OUTPUT` to retain the complete JSON report. Set
`VPM_COOKIE_ENTRY` to an installed package directory to
exercise the same tests against a packed consumer installation. Package checks
run both control and VPM suites. The HTTP archive gate additionally runs local
regressions, actual callers and the full Express acceptance suite on the archives.

The package [README](../../packages/vcookie/README.md) lists the supported API
and intentional VPM validation differences outside the upstream test corpus.
