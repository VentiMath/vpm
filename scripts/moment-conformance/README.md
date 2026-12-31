# Moment countdown checks

Pinned controls are current Moment 2.31.0 and the app's 2.30.1. The implementation
was written independently from the public contract, not copied from either
runtime. `run.cjs` compares calendar additions, invalid dates, explicit offsets,
DST day/second differences, fractional calendar versus elapsed duration fields,
signed zero, large finite values and the countdown tick used
by FuseCountdown. Run in UTC, America/Los_Angeles, America/Vancouver,
Europe/Berlin and Asia/Kathmandu on Node 24 and Bun 1.5.0. The fixed app source revision and scope are in
[provenance](../../packages/vmoment/PROVENANCE.json).

```sh
npm --prefix scripts/moment-conformance ci --ignore-scripts --no-audit --no-fund
for zone in UTC America/Los_Angeles America/Vancouver Europe/Berlin Asia/Kathmandu; do
  TZ="$zone" node scripts/moment-conformance/run.cjs
  TZ="$zone" bun scripts/moment-conformance/run.cjs
done
node --test packages/vmoment/test/countdown.test.cjs
bun test packages/vmoment/test/countdown.test.cjs
node scripts/moment-conformance/types.cjs
node scripts/moment-conformance/archives.cjs
```

TS7 checks NodeNext ESM/CommonJS and Bundler imports, including the caller's type
subpath. Archive checks pack the exact package, install it into fresh npm and Bun
consumers, repeat frozen installs, and exercise exports, declarations, unit and
control comparisons on both runtimes. No network, React rendering or browser
layout occurs in the runtime; this suite checks date semantics, not a deployed
VentiMath page. [Benchmarks](../../packages/vmoment/bench/results/README.md) measure
only the documented operations, not all of Moment.

## Site trial

The app imports the default factory in FuseCountdown. It passes July 28,
2071 to seven coming-soon templates and October 29, 2071 to the component
documentation. These are local dates. The site also accepts a Date or
Moment object and defaults to fifteen calendar days from now.

In an isolated copy of the [recorded site revision](../../packages/vmoment/PROVENANCE.json),
the only application changes for this package were the dependency and the
two import paths. The runtime used `vmoment` and the type was resolved through
`vmoment/moment`. The [scroll integration](../perfect-scrollbar-conformance/README.md#site-trial-with-vmobile-detect)
was present too. The frozen Bun install changed only the two selected package
records, retaining 777. The typecheck, production build and 58 surrounding
UI tests in seven files passed. Those tests do not provide direct timer coverage.

A separate local Vite entry mounted the actual React component in Chrome.
It controlled the clock and interval callbacks while inspecting rendered
fields, completion count and outstanding timers. The original dependencies
and both packed replacements gave identical results across 47 observations
per zone in UTC, Los Angeles, Vancouver, Berlin and Kathmandu. The cases
covered both supplied dates, Date and Moment inputs, 15-day defaults across
clock changes, an expired deadline and a deadline less than a second past.
Unmount also cleared an active timer before expiry.

Two details belong to the component. It rounds the total days while taking
the remaining hours modulo 24, so 36 hours displays as two days and twelve
hours. It completes only when the truncated difference becomes negative.
The comparisons keep both behaviors visible.

The [app benchmark](../../packages/vmoment/bench/application/README.md) uses
Moment 2.30.1 for the two supplied dates, a repeating minute of countdown
ticks, the zero display and completion. It excludes React, browser painting
and timer scheduling. The [2.31.0 benchmark](../../packages/vmoment/bench/results/README.md)
covers the broader date and duration operations separately.

The [first Node recording](../../packages/vmoment/bench/application/node-first.json)
had up to 73.4% variation between identical controls on the coming-soon
date, leaving the direction inconclusive for that case. We repeated the
whole Node application suite with the same driver and inputs. The linked
app report shows the repeat. Both recordings retain all timed samples.
