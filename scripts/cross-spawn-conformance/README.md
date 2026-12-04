# Cross-platform process acceptance

Pinned controls: cross-spawn 8.0.0 (current) and 7.0.6 (app). The application
baseline is ae8fa6f08988a4c2165cdf6fa2e3e3db520140b9: Capacitor's Ionic subprocess
utilities and foreground-child still depend on the older callable convention.
Current cross-spawn 8 has no which dependency; vcross-spawn likewise owns its
small cwd-aware Windows resolver directly instead of adding vwhich/visexe.

- `contract.cjs`: 20 real-process comparisons against both controls, including
  argv, environments, buffers/text, output, nonzero exits and native ENOENT.
- `windows.cjs`: 1,473 checks against current upstream, using a deterministic
  Windows-shaped filesystem/process boundary. Covers PATH/PATHEXT, cwd, file
  URLs, batch/shebang commands, descriptor cleanup on read failure, shell
  options, rejected commands and exact quoting including long backslash runs.
  `load.cjs` only adapts ESM syntax and injects host boundaries; upstream
  algorithms are unchanged. This is not a native-Windows launch measurement.
- `callers.cjs`: unchanged Ionic subprocess source with only cross-spawn replaced;
  output, missing-command and nonzero-exit behavior are compared to the app pin.
  foreground-child selects native spawn on POSIX, so these checks do not claim
  its Windows signal/watchdog lifecycle has been certified.
- `archives.cjs`: the complete four-package VPM closure, fresh/frozen npm and Bun
  installs, CJS/ESM identity, strict TS7 NodeNext/Bundler types and the installed
  runtime/caller contracts on both runtimes.
- Package tests: real streams, immutable arguments/options, timeout, abort,
  maxBuffer, invalid input and explicit shell requests. The native Windows test
  checks batch argument roundtrip and shebang launch; a dedicated Windows CI
  job runs it. It is skipped on macOS/Linux and is not a local acceptance claim.

Run `npm ci --ignore-scripts` here, then the first three scripts under Node and
Bun. Run `node scripts/cross-spawn-conformance/archives.cjs` at the repository root.
The isolated benchmark retains raw process samples, control noise and hashes.
