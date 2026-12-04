# Signal-exit acceptance

Controls are pinned signal-exit 4.1.0 and app 3.0.7. No upstream runtime is
included in the package. `scenario.cjs` executes each termination case in its own
process so cleanup hooks cannot contaminate the test runner.

- `contract.cjs`: eight POSIX exit modes against current upstream (five on
  Windows), plus both load orders with current and legacy installed copies.
  Explicit expected callbacks catch upstream's missing Bun natural/error-exit
  cleanup; self-removal and duplicate-unsubscribe baselines are also retained.
- `callers.cjs`: unchanged Ionic utils-process 2.1.12 exit cleanup and current
  foreground-child 4.0.3, replacing only their signal-exit import.
- Package tests cover ordering, alwaysLast, duplicate and idempotent removal,
  self-removal during dispatch, unrelated signal listeners, reload/later
  instrumentation and the no-process fallback.
- `archives.cjs`: fresh/frozen npm and Bun installs, CJS/ESM/subpaths, runtime
  cases/callers and strict TS7 NodeNext/Bundler consumers.

Run `npm ci --ignore-scripts` here. At the repository root run the unit tests,
`contract.cjs` and `callers.cjs` under Node and Bun; run `archives.cjs` with Node.
The application baseline is ae8fa6f08988a4c2165cdf6fa2e3e3db520140b9.
