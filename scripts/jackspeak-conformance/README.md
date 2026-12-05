# Argument-parser acceptance

Target: jackspeak 4.2.3 (commit a58b42f39e2fb04b28b8169005a5ddbc3302730e).
Application control: jackspeak 3.4.3 through glob 10.5.0, installed under the
app's Google HTTP tooling chain. App baseline: 7293da0f687f37ef506fd0e3e3daaaba41e35348.
Upstream packages live only in the comparison fixture; runtime code is independent.

- `contract.cjs`: 1,600 comparisons against current/app parsing: clusters, repeated
  values, negation, numeric conversion, invalid arguments, defaults, environment
  conversion/writeback, `--`, disallowed positionals and both stopping modes.
- `upstream.cjs`: the pinned upstream field-validation test, seven groups and
  48 runtime assertions, unchanged through a minimal assertion/TypeScript adapter.
  `VPM_JACKSPEAK_CONTROL=1` runs the same cases against upstream. Type inference
  has separate strict TS7 consumers; this adapter does not claim to run upstream's
  typechecker or complete snapshot suite.
- `help.cjs`: 72 help/Markdown/JSON observations. Six fenced-Markdown comparisons
  remove upstream's invisible terminal guards before comparing; VPM explicitly
  asserts that these characters are absent from Markdown. All other comparisons
  are exact.
- `callers.cjs`: 14 unchanged glob CLI observations: help at four widths, version,
  matching, depth limits, ignoring paths, relative output, negation and rejected
  inputs. Only the jackspeak import changes; the app's CLI body is unmodified.
- Package tests: registration/default atomicity, detached input/results,
  environment deletion and precedence, selected-default validation, parseRaw,
  help invalidation, type guards and prototype-looking valid option names.
- `regressions.cjs` / `regressions.json`: retained current/VPM evidence for stale
  environment defaults, aliases reserved by failed registration, and unchecked
  default validation. These findings are not inferred from benchmark differences.
- `archives.cjs`: the five-package VPM closure installed fresh/frozen with npm and
  Bun; CJS/ESM/min identity, installed tests/callers and TS7 consumers.

`upstream/field-validation.ts` is retained from the pinned isaacs/jackspeak commit
under its adjacent Blue Oak license. Run the scripts under Node and Bun after
`npm ci --ignore-scripts`. Windows CI exercises native caller runs; local checks
were on macOS. No browser or deployed-app adoption is claimed.
