# Tailwind build checks

## Node adapter

Use the pinned comparison fixture from the workspace root.

```sh
npm --prefix scripts/tailwind-build-conformance ci --ignore-scripts
node --test packages/vtailwindcss-node/test/*.test.cjs
bun test packages/vtailwindcss-node/test/*.test.cjs
node scripts/tailwind-build-conformance/node.cjs
bun scripts/tailwind-build-conformance/node.cjs
node scripts/tailwind-build-conformance/archives.cjs
```

The independent adapter and the 4.3.5 control compile the same stylesheets.
The example exercises layer order, bare and relative imports, theme and
variant definitions, local plugin loading, typography and aspect ratios.
Twelve builds compare generated CSS, input dependencies, incremental
candidates, source maps and inline comments. Ninety-six optimizer cases
exercise minification, source-map composition and negated media queries.

The archive check packs the entire VPM dependency graph locally. Fresh and
locked installs under npm and Bun exercise the packed code on Node and Bun
with the two declared engine peers. Each install compiles a strict consumer.
The [measurements](../../packages/vtailwindcss-node/bench/results) separate
compilation, map encoding and minification with remapping.

## Vite adapter

Install the Node fixture above first, then run the Vite checks.

```sh
npm --prefix scripts/tailwind-build-conformance/vite ci --ignore-scripts
node --test packages/vtailwindcss-vite/test/*.test.cjs
bun test packages/vtailwindcss-vite/test/*.test.cjs
node scripts/tailwind-build-conformance/vite/contract.mjs
bun scripts/tailwind-build-conformance/vite/contract.mjs
node scripts/tailwind-build-conformance/archives.cjs vite
```

The control uses Vite 8.4.6 with the Tailwind 4.3.5 plugin. Eight production
combinations vary optimization and minification. The development server
compares direct CSS, inline, raw and plain stylesheet requests. The watcher
check writes files, sends deterministic change and creation events and checks
the next CSS response without manually clearing the Vite module cache.
A TSX canvas uses the native 16:9 utility and disables touch gestures.
The check looks for the ratio, its CSS variable and touch policy independently
in both compilers, including after all four watcher events.
The archive check repeats these tests from fresh and locked installations.

In an isolated application build with the same typography plugin on both sides,
switching just the adapter and its dependencies produced 974 byte-identical
files. Both configurations passed 437 focused tests. Chrome measured the
drawing surface at 320 × 180, 640 × 360 and 960 × 540 at both 1× and 2×
pixel density, with unchanged normalized drawing coordinates. These results
describe the consumer trial. The fixture above runs without application code.

The [Vite benchmarks](../../packages/vtailwindcss-vite/bench/results)
time an in-memory production CSS build and a second development request
after invalidating the stylesheet in Vite. The development measurement
excludes server startup. Both measurements use a small fixture.


## Coordinated release check

Install both fixtures above and the [typography controls](../tailwindcss-typography-conformance).
Use an empty output directory and a commit that includes the adapters.

```sh
out=$(mktemp -d)
node scripts/pack-app-release.cjs --family vtailwindcss-vite --ref HEAD --tag vtailwindcss-vite-4.3.5 --out "$out/tailwind"
node scripts/check-app-release.cjs "$out/tailwind"
```

The two application imports are the Vite adapter and the typography
plugin. The release also includes the Node adapter, vmagic-string,
vremapping and vsource-map-js. Four unchanged mapping packages reuse
the verified URLs from the Babel 8.1.9 r2 release. The graph check follows
imports from their actual callers and checks that both remapping paths
share one tracer and all three consumers share one codec.

Before publication the npm check uses local archive overrides. Bun installs
the standalone leaves and external peers first, then checks the extracted
archive contents. After publication add `--published` to the verifier.
It compares every public asset with the staged bytes and runs fresh and
locked installs from the consumer manifest without those substitutions.

The installed build combines the prose plugin, dark mode, a local JS icon
plugin and a scratch canvas. The separate [Node measurements](../../packages/vtailwindcss-node/bench/release)
include builds with and without source maps. The [Vite run](../../packages/vtailwindcss-vite/bench/release)
and [repeat](../../packages/vtailwindcss-vite/bench/confirmation) measure
a small fixture. The initial Node production build was 15.7% slower.
In the repeat it was 4.3% faster and the control spread was 36.9%.
These runs do not establish a repeatable change in build time.
