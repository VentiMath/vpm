# Foreground-child acceptance

Controls are current foreground-child 4.0.3 and app 3.3.1. Runtime code is written
independently; neither control is loaded by vforeground-child.

- `contract.cjs`: real normal/numeric/async/signal exits against both controls,
  32 argument overload comparisons, and listener counts after retaining a parent.
- Package tests cover signal-proxy cleanup, normal watchdog shutdown, abrupt
  watchdog-parent death, IPC forwarding without removing existing listeners,
  handled spawn failures and rejected-cleanup resource cleanup. The abrupt-death
  test owns the watched child and observes its actual close event; it does not
  infer success from a failed process-table query. POSIX signal tests skip on
  Windows. All test-created processes have bounded supervision and cleanup.
- `callers.cjs` copies the app's glob 10.5.0 CLI into a temporary fixture and
  changes only its foreground-child import specifier. Its unchanged command
  dispatch passes matched filenames (including spaces), successful and nonzero
  statuses against both controls. This pinned caller is comparison-only, not a
  recommendation to install the older glob release.
- `archives.cjs`: exact two-package closure, fresh/frozen npm and Bun installs,
  runtime contracts/callers, ESM/CJS/subpaths and strict TS7 consumers.

Run `npm ci --ignore-scripts` here, then Node/Bun unit tests, `contract.cjs` and
`callers.cjs` from the root. Run archives with Node. The application baseline is
ae8fa6f08988a4c2165cdf6fa2e3e3db520140b9. Measurements separate helper costs from
actual child-plus-watchdog lifecycle and retain isolated control noise.
