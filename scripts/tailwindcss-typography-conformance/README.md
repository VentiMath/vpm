# VentiMath typography checks

The controls run Tailwind CSS 4.1.4 with `@tailwindcss/typography` 0.5.16
(the application pin) or 0.5.20 (the compatibility target). The VPM
plugin uses the same Tailwind host. Only this test directory installs
the two upstream plugins.

From the repository root, use Node 24, Bun 1.4.4 and Chrome. Set `CHROME_BIN`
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

At app revision `70f97bab` the scanner found 28,015 candidates. The output
sizes before minification were 171,745 bytes for 0.5.16, 171,829 bytes
for 0.5.20 and 162,021 bytes for VPM. The site's 13px override and the
Help Center's `max-w-none` still apply.

Both the public fixture and the site stylesheet run 16 synthetic scenes
covering the guide wrapper, regular, compact and nested documentation,
light and dark themes, wide LTR and narrow RTL layouts. Each set checks
1,064 elements, including their geometry, pseudo-elements and excluded
widgets. Computed styles and full-page Chrome screenshots matched 0.5.20.
The only observed computed difference from 0.5.16 was the restored keyboard
shadow. That version emits `NaN` shadow components with the site's colors
and a unitless divider width. Tailwind preflight already draws the divider.
VPM emits the valid color mix and `1px` width used by 0.5.20.

## Performance

The [benchmark](../../packages/vtailwindcss-typography/bench/results/README.md)
times registration, compilation and CSS generation using the same in-memory
theme, preflight and utility sheets. The baseline is 0.5.16. Module loading,
filesystem reads, the scanner and Vite are outside the measurement.

The original Node all-class and Bun guide results overlap control noise.
We preserved those runs and repeated both suites starting with VPM
(`BENCH_FIRST=vpm`, writing to `node-recheck.json` and `bun-recheck.json`).
Both orders are balanced within each recording. All four repeat comparisons
were faster than their same-code control variation.

| Repeated fixture | [Node 24](../../packages/vtailwindcss-typography/bench/results/node-recheck.json) | [Bun 1.4.4](../../packages/vtailwindcss-typography/bench/results/bun-recheck.json) |
| --- | ---: | ---: |
| Guide | 13.34 → 9.78 ms | 9.76 → 6.41 ms |
| All site prose classes | 13.81 → 10.58 ms | 9.24 → 6.31 ms |
