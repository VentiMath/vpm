# Capacitor App comparisons

The two locked installations in [the core suite](../capacitor-core-conformance)
pair App 8.1.1 with Core 8.2.0 and App 9.0.2 with Core 9.2.0. The tests run
the upstream combinations independently and compare both to the two VPM packages.

```sh
npm --prefix scripts/capacitor-core-conformance ci --ignore-scripts --no-audit --no-fund
npm --prefix scripts/capacitor-core-conformance/current ci --ignore-scripts --no-audit --no-fund
node --test packages/vcapacitor-app/test/*.test.cjs
bun test packages/vcapacitor-app/test/*.test.cjs
node scripts/capacitor-app-conformance/check.cjs
bun scripts/capacitor-app-conformance/check.cjs
node scripts/capacitor-core-conformance/archives.cjs
```

Each runtime checks visibility transitions, callback payloads, language and
unsupported methods on web. Simulated iOS and Android transports cover a link
during startup, a second link, handle removal, an absent launch and a failed
read. The archive check runs the same traces in Chrome, verifies one shared
plugin registry across import styles, compiles NodeNext and bundler consumers,
and tests fresh and frozen npm and Bun installs with local tarballs.

## Application check

An isolated VentiMath install on Bun 1.5.0 switched the Core and App imports
and test mocks to their packed VPM packages. Native dependencies remained
installed. TypeScript and 58 tests across ten files passed before and after.
Only the VPM versions of the two JavaScript modules appeared in the new
production chunks. The web lifecycle test also replaces the document while
subscribed and checks that the old document stops dispatching.

The application link handler was also exercised in Chrome with simulated
shells. A queued link and identical launch response navigated once with the
query and fragment intact. A different host was ignored and a later valid
link navigated. The results matched the existing plugins for web, iOS and
Android. Physical devices and OS link association still require verification.

## Benchmarks

```sh
D=packages/vcapacitor-app/bench
OUTPUT=$D/results/node-isolated.json node $D/compare.cjs
OUTPUT=$D/results/bun-isolated.json bun $D/compare.cjs
node scripts/render-bench-report.cjs packages/vcapacitor-app results compare.cjs
```

The [measurements](../../packages/vcapacitor-app/bench/results/README.md) compare
the two JavaScript packages together against App 9.0.2 and Core 9.2.0. The
in-memory iOS transport delivers a callback during the launch URL lookup.
These timings exclude device startup and native message transport.

## Staged JavaScript package pair

Pack the `vcapacitor-app` family with `scripts/pack-app-release.cjs`.
Both App and Core appear in the consumer manifest because the site imports
both directly. App's internal dependency uses the same Core URL. The
[installed checks](../capacitor-core-conformance/installed.cjs) compare
the actual module path used by App and the host, then exercise browser
and simulated native events against both upstream control versions.

Before publication Bun cannot fetch the nested Core URL. The archive check
installs Core from disk with a frozen lock and extracts the exact App
archive alongside it. After publication the public check must install both
URLs with fresh and frozen locks. Keep the native Capacitor dependencies
for iOS and Android and verify both device builds before adoption.
