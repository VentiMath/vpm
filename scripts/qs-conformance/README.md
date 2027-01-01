# Browser settings checks

VentiMath's settings dialog shares JSON inside a query field. The reader
parses the location's search string with the initial question mark and
checks that the field is a string. A separate [HTTP suite](../../packages/vqs/test/)
covers the broader qs 6.17.2 target. This fixture pins the site's 6.14.0
control and keeps it out of the published package.

## Reproduce

Run from the repository root with VPM's workspace dependencies installed.

```sh
npm --prefix scripts/qs-conformance ci --ignore-scripts
node scripts/qs-conformance/check.cjs
bun scripts/qs-conformance/check.cjs
node scripts/qs-conformance/archives.cjs
node --test packages/vqs/test/query.test.cjs
bun test packages/vqs/test/query.test.cjs
npm --prefix scripts/reader-conformance ci --ignore-scripts
OUTPUT=packages/vqs/bench/settings/chrome.json node packages/vqs/bench/browser.cjs
```

The comparison checks 256 settings links and 1,024 parses, including
duplicate keys, appended flags, nested fields, literal plus signs and
non-ASCII text. Clean and frozen npm and Bun installs check the packed
entry points on both runtimes. Strict NodeNext and Bundler compilation
must load the installed archive's own declarations without @types/qs.

The [Chrome run](../../packages/vqs/bench/settings/chrome.json) measures a
round trip from JSON serialization through query encoding, query parsing
and JSON parsing. Four balanced process pairs recorded 12 blocks of 500
calls on each side after warmup. Median paired time fell 37.4% against
qs 6.14.0. Two identical-source pairs varied by up to 5.2%.
[Node and Bun measurements](../../packages/vqs/bench/settings/README.md)
separate the read and write costs. No benchmark times React rendering.

## Consumer trial

In a disposable site checkout at the [recorded revision](../../packages/vqs/PROVENANCE.json),
switching both settings imports to vqs and direct Lodash imports to
vlodash removed both direct type dependencies. Vite, the frontend typecheck
and 272 tests in 11 files passed on the original and migrated installs.
In Chrome, the real settings dialog produced an identical query string and
the reader restored the same settings. Duplicate and missing values both
returned the same empty result.

The root Firebase Functions SDK still pulled in qs through Express and
@types/qs through its declarations. One site test imported routing logic
through the HTTP endpoint. A separate trial moved the routing logic into
a module independent of the handler, kept the existing server exports and
changed that test's import. This allowed the site to drop its root SDK pin
and both transitive packages. The backend kept its own SDK dependency.
The two migrated site builds were byte-identical. The backend typecheck,
build and 79 targeted tests passed with the split. These were isolated
checks. The VPM package does not modify the consuming application.

## Checking for a complete frontend removal

Look for nested copies of `qs` as well as the two direct names in the
resolved lock. In the follow-up site trial, the root SDK brought in two
extra copies through Express and body-parser. Express also kept `@types/qs`
reachable. Separating the route test from the HTTP entry point removed
that dependency on the site side. No backend manifest change was needed.

With that split in place, replacing just the two direct pins with a packed
`vqs` removed 20 lock records and added one on Bun 1.5.0. This includes
the query parser's private dependencies. The count depends on their other
callers. Both site imports use the bundled declarations.

We also tested the switch alongside `vlodash` with the CSS build inputs held
constant. The two changes together reduced emitted JavaScript by 101,703
bytes across 421 uncompressed files. This measures build output across all
chunks. Type checking and the production build passed. The same five of
570 tests failed in both the untouched and migrated test runs.
A separate check with the calendar clock aligned to the fixtures and
`CSS.escape` exposed to dialog tests passed all 570 on the migrated build.
