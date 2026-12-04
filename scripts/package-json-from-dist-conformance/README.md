# Package metadata location acceptance

Pinned target/app helper: package-json-from-dist 1.0.1. Runtime source is written
independently. Upstream exists only in this comparison fixture. The recorded app
baseline is ae8fa6f08988a4c2165cdf6fa2e3e3db520140b9.

- `contract.cjs`: 1,730 upstream path/JSON comparisons across source/dist,
  ordinary/scoped/nested installs, Bun/pnpm/store layouts, URL objects/strings,
  source fallbacks and deterministic Windows drive/UNC paths. Direct-dist,
  normalized Windows paths and malformed-store differences are explicit.
- Package tests: actual JSON reads, edits, independent return objects, missing
  files, parse errors, prototype-looking keys, URL encoding and invalid input.
- `callers.cjs`: ten unchanged glob 10.5.0/rimraf 6.1.3 CLI observations in source
  and scoped installed layouts. Only the metadata-helper import is substituted.
  Version/help output and glob matches agree; rimraf never deletes anything.
- `archives.cjs`: fresh/frozen npm+Bun installs, CJS/ESM identity, installed
  unit/differential/caller checks and strict TS7 NodeNext/Bundler consumers.

Run `npm ci --ignore-scripts` here, then the unit tests, `contract.cjs` and
`callers.cjs` under Node and Bun. Run archives with Node from the repository root.
Windows CI runs the applicable native path and caller checks; local macOS tests
use `path.win32` for Windows path generation and make no native-host claim.
