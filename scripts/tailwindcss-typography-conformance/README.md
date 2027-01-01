# VentiMath typography checks

The controls run Tailwind CSS 4.3.5 with `@tailwindcss/typography` 0.5.16
(the application pin) or 0.5.20 (the compatibility target). The VPM
plugin uses the same Tailwind host. Only this test directory installs
the two upstream plugins.

From the repository root, use Node 24, Bun 1.5.0 and Chrome. Set `CHROME_BIN`
when Chrome is outside its standard location.

```sh
npm --prefix scripts/tailwindcss-typography-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vtailwindcss-typography/test/*.test.cjs
bun test packages/vtailwindcss-typography/test/*.test.cjs
node scripts/tailwindcss-typography-conformance/contract.cjs
bun scripts/tailwindcss-typography-conformance/contract.cjs
node scripts/tailwindcss-typography-conformance/archives.cjs
```

The contract checks incremental utility generation and a clean rebuild.
The archive check runs the tests and contracts from fresh, locked npm and
Bun installs, checks the strict TypeScript consumer and Tailwind plugin
types, and exercises the npm install in offline Chrome.

## Application check

To include the private site's stylesheet, set `VPM_STYLES_ROOT` to an
absolute path to the site with dependencies installed when running
`archives.cjs`. The check scans `src`, copies the styles and local
Tailwind plugins into the isolated consumer and changes only the plugin
specifier in memory. It does not write to the application.

The original application trial used revision `d4a643fe` with the legacy aspect-ratio
plugin removed and the editor styles expressed as plain CSS. The scanner
found 30,737 candidates. Output before minification measured 171,801 bytes
for 0.5.16, 171,885 bytes for 0.5.20 and 161,858 bytes for VPM. The site's 13px override and the
Help Center's `max-w-none` still apply.

Both the public fixture and the site stylesheet run 20 synthetic scenes
covering the guide wrapper, the 72rem flex column, regular, compact and nested documentation,
light and dark themes, wide LTR and narrow RTL layouts. Each set checks
1,328 elements, including their geometry, pseudo-elements and excluded
widgets. Computed styles and full-page Chrome screenshots matched 0.5.20.
The only observed computed difference from 0.5.16 was the restored keyboard
shadow. That version emits `NaN` shadow components with the site's colors
and a unitless divider width. Tailwind preflight already draws the divider.
VPM emits the valid color mix and `1px` width used by 0.5.20.

## Release candidate

Use a fresh output directory. The release verifier and the offline archive
check share the same installed plugin checks, including the strict type
consumer, incremental builds and browser comparisons.

```sh
out=$(mktemp -d)
node scripts/pack-app-release.cjs --family vtailwindcss-typography --ref HEAD --tag vtailwindcss-typography-0.5.20 --out "$out/typography"
node scripts/check-app-release.cjs "$out/typography"
```

On VentiMath `8b101891` the release verifier scanned 30,755 candidates with
the site's existing Tailwind 4.3.5 configuration. The unminified sheet was
161,769 bytes with the staged plugin, 171,712 with 0.5.16 and 171,796 with
0.5.20. The same 20 Chrome scenes matched 0.5.20 on the real stylesheet.

A second clean install replaced only the development dependency and its
`@plugin` directive. The root Bun lockfile went from 740 to 736 entries.
The upstream plugin, cssesc, lodash.castarray, lodash.merge and
postcss-selector-parser dropped out. Type checking, the production build,
393 focused tests and 11 source checks passed. The [combined release](../../docs/INSTALLATION.md#tailwind-build-and-typography)
also verifies both adapters with the plugin installed.

## Performance

The [benchmark](../../packages/vtailwindcss-typography/bench/results/README.md)
times registration, compilation and CSS generation using the same in-memory
theme, preflight and utility sheets. The baseline is 0.5.16. Module loading,
filesystem reads, the scanner and Vite are outside the measurement.

The initial Tailwind 4.3.5 runs had enough variation between identical
controls to leave both results inconclusive. In the [release check](../../packages/vtailwindcss-typography/bench/release/README.md)
the Help Center build took 20.2% less time on Node and 26.6% less on Bun.
The all-classes build took 20.8% less on Node. One Bun pair reversed
direction, leaving that comparison inconclusive. These measurements cover
plugin compilation only.

### Historical Tailwind 4.1.4 controls

The original Node all-class and Bun guide results overlap control noise.
We preserved those runs and repeated both suites starting with VPM
(`BENCH_FIRST=vpm`, writing to `node-recheck.json` and `bun-recheck.json`).
Both orders are balanced within each recording. All four repeat comparisons
were faster than their same-code control variation.

| Repeated fixture | [Node 24](../../packages/vtailwindcss-typography/bench/results/node-recheck.json) | [Bun 1.4.4](../../packages/vtailwindcss-typography/bench/results/bun-recheck.json) |
| --- | ---: | ---: |
| Guide | 13.34 → 9.78 ms | 9.76 → 6.41 ms |
| All site prose classes | 13.81 → 10.58 ms | 9.24 → 6.31 ms |
