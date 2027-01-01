# Capacitor bridge checks

The fixtures pin two independent controls. The first matches the site's
`@capacitor/core` 8.2.0 and `@capacitor/app` 8.1.1. The second pairs core 9.2.0
with App 9.0.2. The npm libraries and `tslib` stay in the comparison fixtures.

```sh
npm --prefix scripts/capacitor-core-conformance ci --ignore-scripts
npm --prefix scripts/capacitor-core-conformance/current ci --ignore-scripts
node --test packages/vcapacitor-core/test/*.test.cjs
bun test packages/vcapacitor-core/test/*.test.cjs
node scripts/capacitor-core-conformance/check.cjs
bun scripts/capacitor-core-conformance/check.cjs
node scripts/capacitor-core-conformance/archives.cjs
```

Each control gets a fresh realm for web, simulated iOS and simulated Android.
The Node and Bun checks compare core plugin calls. The Chrome checks bundle the
unchanged App plugin against each core and the installed VPM archive. They check
browser visibility changes, app URLs, push callbacks, Google and Apple sign-in
dispatch, missing methods, rejection propagation and listener cleanup. Native
responses are synthetic. Chrome cannot verify device registration or OAuth.

The archive check also verifies the packed file list, clean and frozen offline
installs with npm and Bun, shared CommonJS and ESM state and strict TypeScript
resolution.

## Application check

Verified a scratch checkout of VentiMath `9d3feb22` on 2026-12-20. All 11
direct source imports and the corresponding test mocks used `vcapacitor-core`.
The Vite alias for `@capacitor/core` used the absolute path of the installed
`index.mjs` so the existing App plugin and the application shared a single
registry. The TypeScript path mapping pointed to the same entry.

- Site typecheck and 54 tests in nine mobile, routing and authentication
  files passed. The production build included App and the VPM bridge with
  no upstream core module in its chunks.
- In Chrome, the real link handler deduplicated a queued launch URL, rejected
  another host and routed a later link. The iOS simulation delivered a push
  action, registered a token and removed it on sign-out. The Android simulation
  omitted the Push plugin and returned `UNIMPLEMENTED`. The web simulation
  issued no native calls. Requests were recorded locally.
- Physical iOS and Android checks remain open. This package has no native
  implementation and does not replace the CLI.

A follow-up with both packed VPM packages on Bun 1.5.0 passed typechecking,
58 tests in ten files and the production build. Chrome traces from the
application handlers matched the original packages on all three simulated
platforms. Two concurrent device registration attempts produced one POST
on iOS, followed by one DELETE on sign-out. A separate regression test
holds callbacks from both a throwing bridge and an asynchronously rejected
subscription. Neither can deliver after retry.

## Benchmarks

```sh
D=packages/vcapacitor-core/bench
OUTPUT=$D/results/node-isolated.json node $D/compare.cjs
OUTPUT=$D/results/bun-isolated.json bun $D/compare.cjs
node scripts/render-bench-report.cjs packages/vcapacitor-core results compare.cjs
```

The [recordings](../../packages/vcapacitor-core/bench/results/README.md)
compare JavaScript dispatch to core 9.2.0 in isolated workers. The simulated
iOS host returns a constant token and retains a callback until removal.

The clean and frozen lockfiles must match byte for byte. After reinstall,
the App plugin and the host must resolve the same Core file before testing
shared plugin identity in CommonJS and ES modules. This catches nested
bridge copies even when a global registry makes the web calls look correct.
