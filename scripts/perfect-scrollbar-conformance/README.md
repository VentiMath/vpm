# Desktop scrollbar checks

Pinned control: Perfect Scrollbar 1.5.6. VentiMath main
`af20f8327e01fe6413e8f4bf2c0bb9c8f8ae8899` imports the constructor and CSS in
`src/@fuse/core/FuseScrollbars/FuseScrollbars.tsx`, subscribes to ten `ps-*` events,
sets native scroll positions, and destroys the instance in effect cleanup. Its
options expose wheel propagation and X suppression. Mobile, touch-capable and
native environments do not instantiate it.

The implementation and CSS were independently authored from public declarations,
caller evidence and black-box behavior. Upstream runtime code was not copied.
The React fixture exercises that public lifecycle with the two actual options;
it is a representative caller, not a copy of the full private app component.

```sh
npm --prefix scripts/perfect-scrollbar-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vperfect-scrollbar/test/scrollbar.test.cjs
bun test packages/vperfect-scrollbar/test/scrollbar.test.cjs
node scripts/perfect-scrollbar-conformance/run.cjs
bun scripts/perfect-scrollbar-conformance/run.cjs
node scripts/perfect-scrollbar-conformance/types.cjs
node scripts/perfect-scrollbar-conformance/browser.cjs
node scripts/perfect-scrollbar-conformance/archives.cjs
```

Node/Bun tests cover geometry bounds, validation, ownership, event deduplication,
wheel propagation, suppression, updates, reentrant updates and nested scrolling, destruction during events, generated IDs,
horizontal keyboard navigation and native button behavior. jsdom supplies DOM
APIs; explicit dimensions stand in for its absent layout engine. Runtime globals
are bound to that DOM for the unchanged upstream control.

Chrome compares geometry and interactions at two viewport widths using each
package's own stylesheet. Keyboard and thumb dragging use real CDP input; wheel,
rail paging, boundaries, options and effect cleanup are also checked. VPM-specific
checks cover automatic content and ancestor-direction updates, scrollbar ARIA,
RTL thumb bounds, same-origin iframe events and removal of destroyed listeners.
These are Chrome checks, not Safari/Firefox or screen-reader certification.

The fixture subscribes before changing native scroll positions. At each scroll
event it checks both rails against their container with less than one pixel of
tolerance, plus both thumbs’ accessible values. The positions cover vertical,
diagonal, end and return-to-origin movement. Resize and direction changes have
a bounded wait for their observers. A missing event still fails the check.

## Archive verification

On December 19, 2026 the original rail check passed 16 repetitions across
390 and 1024 px viewports under 6× Chrome CPU throttling. The November failure
could not be reproduced. The updated checks passed the same stress run and
a clean archive install. This changes the test timing and coverage only.

A separate local check mounted the unchanged FuseScrollbars component from
the revision above in Strict Mode. The fixture supplied a route, enabled
custom scrollbars, and constrained the wrapper to 300 × 200 px. With both
the npm control and packed VPM implementation, scrolling emitted the caller's
callback, a route change returned to the top, one vertical rail survived
the re-render and unmount removed it. The private app source stays outside
this repository.

The archive gate installs the exact package through npm and Bun, repeats frozen
installs, and checks CJS/ESM/CSS exports, installed runtime tests, strict TS7
NodeNext/Bundler declarations and browser behavior. No runtime dependency is
resolved from an unpublished package name.

The benchmark uses the repository's isolated-process harness, balanced ordering,
identical-source controls, fixed jsdom dimensions and retained validated results.
It times construction/destruction, explicit geometry refresh and native scroll
callbacks. Browser layout/paint and touch inertia are outside the measurement.

The fixed-layout DOM fixture restores the original global property descriptors
when it closes, including overlapping fixtures closed out of order. This keeps
Bun's shared-process suite from leaking a browser document or Event constructor
into later native-event and server-rendering tests. The regression lives in
`scripts/test/perfect-scrollbar-fixture.test.cjs`.

## Mobile fallback in FuseScrollbars

VentiMath revision `bee68e70` has one caller of mobile-detect 1.4.5. FuseScrollbars reads the truth value of `mobile()` once when the module loads. A positive result, a touch signal, or a native Capacitor shell selects native scrolling. Only a browser that satisfies none of these checks can initialize Perfect Scrollbar.

| Example input | Other signal | Result | Requires the UA check |
| --- | --- | --- | --- |
| Desktop Chrome | None | Custom scrollbar eligible | Yes, to establish a negative result |
| Desktop-style iPad UA | Positive touch-point count | Native scrolling | No |
| Desktop UA in a native shell | Capacitor native | Native scrolling | No |
| Android tablet UA | No touch or native signal reported | Native scrolling | Yes |
| Opera Mini or Alcatel feature-phone UA | No touch or native signal reported | Native scrolling | Yes |

**Keep the 1.4.5 UA fallback.** Checking touch and Capacitor first preserves the decision and avoids constructing the detector when either already selects native scrolling. The fixture exercises that change in isolation. VentiMath’s current code still evaluates the detector first.

The pinned upstream corpus contains 1,603 records and 1,590 distinct UA strings. For each string, the test toggles touch-event support, a positive touch-point count, and the native-shell result independently. All 12,720 decisions matched the app’s original predicate on Node 24 and Bun 1.4.4. With every capability absent, the detector selected native scrolling for 1,523 distinct UAs. A comparison regex covering Android, iOS, Mobile, Silk, Kindle, BlackBerry and Opera Mini missed 72 of them. These are synthetic capability combinations over upstream fixtures. They do not estimate prevalence among VentiMath users. [Pinned UA corpus](https://github.com/hgoebl/mobile-detect.js/blob/2e1697b506cd13bc36906f8437f7a8327010f373/tests/data/user-agents.js)

In a batch containing one touch phone, one native shell, one desktop browser and one UA-only mobile client, checking capabilities first took 55% less time on Node and 54% less on Bun. In the fallback-only batch the difference was within measurement noise. These timings measure the decision after importing the detector. [Node samples](mobile-bench/node24.json) · [Bun samples](mobile-bench/bun.json)

## Site trial with vmobile-detect

A clean source copy used the packaged default import with the app's own
`vperfect-scrollbar` 1.5.6, Material styles, settings context and router.
Only the detector dependency and import changed. TypeScript and the Vite
production build passed. Chrome ran a separate local Vite entry mounting
the real component. Desktop Windows and Mac created custom scrollbars.
Touch-only Windows, a simulated native shell, desktop-mode iPad with touch
points, iPhone, Android tablet and Android phone used the native path.
The iPhone and tablet supplied only a user agent.

Each of the eight profiles went through mount, content update, disabling
custom scrollbars, re-enabling them and unmount. The checks compared rail
counts, scroll callbacks, position styles, scroll resets, element refs and
listener cleanup. All matched the original. The signals were simulated in
Chrome, without a physical device or native app.

Run these commands from the repository root. The default comparison reads
the checked-in, hash-verified fixture. The optional last command evaluates
the actual decision in the given checkout without writing to it.

```sh
npm --prefix scripts/perfect-scrollbar-conformance ci --ignore-scripts
node --test packages/vmobile-detect/test/*.test.cjs
bun test packages/vmobile-detect/test/*.test.cjs
node scripts/perfect-scrollbar-conformance/mobile-check.cjs
bun scripts/perfect-scrollbar-conformance/mobile-check.cjs
node scripts/perfect-scrollbar-conformance/mobile-archives.cjs
node scripts/perfect-scrollbar-conformance/mobile-check.cjs bundled "$CHECKOUT" "$REVISION"
```

The [application measurements](../../packages/vmobile-detect/bench/application/README.md)
keep the site's current evaluation order for both detectors. The historical
capability-first experiment above measures a separate caller change.

## Release checks

From the repository root, choose an empty output directory in `OUT` and
set `REF` to the source commit. The release uses the VPM name for both
the tag and the direct dependency. The last command downloads the four
public assets, compares them to the local files and tests URL installs.

```sh
node scripts/pack-app-release.cjs --family vperfect-scrollbar --ref "$REF" --tag vperfect-scrollbar-1.5.6 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
# After publication
node scripts/check-app-release.cjs "$OUT" --published
```

The [installed detector check](../mobile-detect-conformance/installed.cjs)
exercises the same scroll decision from npm and Bun installs of the release.
It keeps the desktop-style iPad touch fallback and native shell override.
To compare the decision in a separate checkout, run
`node scripts/perfect-scrollbar-conformance/mobile-check.cjs bundled <checkout> <revision>`.
The command reads the scroll gate from Git and uses local user-agent fixtures.
