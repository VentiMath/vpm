# Executable PATH lookup acceptance

Pinned controls: which 7.0.0 and application which 2.0.2, plus unchanged
cross-spawn 7.0.6. Application main ae8fa6f0 installs this chain through
Capacitor → Ionic subprocess utilities. Upstream controls are test-only.

- `contract.cjs`: 480 generated real-filesystem comparisons across hit/miss,
  ordering, duplicate directories and all-result options; 12 Windows-shaped
  candidate/order comparisons against current upstream. The generator asserts
  that more than 100 cases actually find an executable.
- `callers.cjs`: the exact cross-spawn resolver source, with only its dependency
  binding changed. Tests PATH, custom cwd, relative paths, missing commands and
  restoration of cwd. No command executes.
- `packages/vwhich/test/search.test.cjs`: independent outcomes for symlinks,
  permission changes, missing files, callbacks, environment mutations, quoted
  paths, delimiters, CLI output and exit status. CLI fixtures contain synthetic
  files; those executables are discovered but never run.
- `archives.cjs`: packs visexe and vwhich together, pins the local archive in
  a staged manifest, then verifies fresh/frozen npm+Bun installs, the installed
  CLI link, CJS/ESM identities, both runtime suites and TS7 NodeNext/Bundler.
  This is local archive acceptance, not public release-URL verification.

Run the tests and contract/caller scripts on Node and Bun. Windows candidate
ordering is simulated; native Windows filesystem/process integration is not
claimed. The newer empty-PATH/delimiter rules and the corrected CLI separator
are documented in the package README.
