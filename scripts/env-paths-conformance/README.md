# Application-directory checks

Controls pin env-paths 4.0.0, the app's 2.2.1 and Capacitor 8.2.0. Their registry
integrities are recorded in package-lock.json. Shipping code has no dependencies.

- `upstream.cjs` verifies the commit/hash-pinned, unmodified upstream test source
  and runs its five macOS and six Linux cases through a minimal AVA assertion
  adapter. Bun only converts module syntax; the assertions are unchanged. The
  upstream default assertion is not Windows-aware (it expects the app name at
  the end of every path), so Windows uses the independent checks below.
- `contract.cjs` compares 13,152 current results/rejections and 1,920 legacy
  results over macOS, Windows, Linux and FreeBSD path implementations, twelve
  environment configurations, names and suffix values. No native Windows run is
  claimed. The 4.0.0 control is compiled into ignored node_modules for VM loading.
- `callers.cjs` checks the hashed, unchanged Capacitor ENV_PATHS initializer,
  system-config read/write and IPC log-opening code. Files live only in a fresh
  temporary directory. UUID, logging, subprocess fork and network are explicit
  local stubs; no telemetry is sent. `VPM_ENV_PATHS_PACKAGE` selects an installed
  archive for the same caller check. Filesystem calls use built `vfs-extra`.
- `archives.cjs` checks fresh/frozen npm and Bun installs under the original
  `env-paths` name, zero runtime dependencies, CJS/ESM, unchanged callers and
  TypeScript 7 NodeNext/Bundler consumers without ambient platform types.

```sh
npm --prefix scripts/env-paths-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/venv-paths/test/*.test.cjs
node scripts/env-paths-conformance/upstream.cjs
node scripts/env-paths-conformance/contract.cjs
node scripts/env-paths-conformance/callers.cjs
node scripts/env-paths-conformance/archives.cjs
```

The first three runtime checks also run on Bun. Public release and app adoption
remain separate from this source verification.

## Capacitor terminal colors

Run the env-paths fixture install above. The color contract uses the pinned Capacitor 8.2.0 and prompts 2.4.2 dependencies. It checks 28,600 styles and combinations across the two installed kleur versions and the 4.1.5 flat entry, then compares 27 simulated terminal environments. The boolean check treats missing TTY information as false.

The unmodified prompt runs with synthetic input and output at three widths, with colors enabled and disabled. The CLI check uses a temporary project with the same `build` web directory and `capacitor.config.json` file name as the application. It verifies the missing directory, missing index and successful build cases without executing a native sync.

```sh
node scripts/env-paths-conformance/kleur-contract.cjs
bun scripts/env-paths-conformance/kleur-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vkleur scripts/env-paths-conformance/kleur-contract.cjs
```

## Capacitor home paths

Compare the installed untildify 4.0.0 under Ionic with 6.0.0 in a separate fixture. There are 803 shared results and 61 current-account expansions on the recorded machine. The number depends on the local username. Eight additional cases show the 6.0.0 control truncating a named path at a line terminator. VPM preserves the entire suffix.

The test covers account lookup failure and simulated home directory values, then runs the Capacitor build directory checks with the path helper alone and, in the workspace, together with vkleur. No device or mobile project is modified.

```sh
npm --prefix scripts/env-paths-conformance ci --ignore-scripts
npm --prefix scripts/env-paths-conformance/current ci --ignore-scripts
```

```sh
node scripts/env-paths-conformance/untildify-contract.cjs
bun scripts/env-paths-conformance/untildify-contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vuntildify scripts/env-paths-conformance/untildify-contract.cjs
```
