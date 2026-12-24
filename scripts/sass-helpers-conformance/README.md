# Sass helper comparisons

Run `npm ci --ignore-scripts` in this directory. The pinned Sass
Embedded compiler is 2.3.0. Run each comparison with Node 24
and Bun. The fixtures load isolated copies of the unchanged consumers and
verify the package resolution paths before executing them.

## Diagnostic color

`colors.cjs` checks 6,720 combinations against supports-color 8.1.1,
including terminal capabilities, redirected output, CI settings, explicit
CLI requests and environment overrides. It isolates forced settings between
groups. A separate sequence records the difference when a force is removed.
Checks against the real compiler request builders cover both defaults and
explicitly enabled or disabled color.

The [color measurements](../../packages/vsupports-color/bench/results)
time explicit stream probes. Sass normally reads a snapshot once, so the
probe timings say little about compilation time.
