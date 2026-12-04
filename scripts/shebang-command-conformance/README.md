# Shebang command acceptance

Pinned shebang-command 2.0.0 and the unchanged cross-spawn 7.0.6 file-reader
caller. Runtime code is independently written; upstream is installed only in
this comparison fixture. The application baseline is ae8fa6f08988a4c2165cdf6fa2e3e3db520140b9.

- `contract.cjs`: 2,016 head/path/argument/line-ending combinations, including
  missing interpreters, duplicate spaces, CRLF and the limited env grammar.
- `callers.cjs`: eight cases through the unchanged file reader, injecting only
  the replacement helper; includes missing files and the 150-byte boundary.
- `archives.cjs`: exact two-package closure, fresh and frozen npm/Bun installs,
  CJS/ESM identity, runtime tests/comparisons and strict TS7 consumers.

Run `npm ci --ignore-scripts` here, then run the first two scripts with Node
and Bun. Run `node scripts/shebang-command-conformance/archives.cjs` at the
repository root. Package unit tests cover long paths and invalid input.
