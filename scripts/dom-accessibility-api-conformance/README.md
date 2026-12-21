# DOM accessibility checks

The control packages are dom-accessibility-api 0.5.16 (Testing Library DOM
10.4.1 in the site), 0.6.3 (the site's Jest DOM installation) and 0.7.1
(the reference for the public API). All controls, jsdom, the bundler and
the Chrome driver live in this test fixture.

## Run from the repository root

Use Node 24, Bun 1.4.4 and Chrome. Set `CHROME_BIN` if the browser is
installed outside the default locations.

```sh
npm --prefix scripts/dom-accessibility-api-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vdom-accessibility-api/test/*.test.cjs
bun test packages/vdom-accessibility-api/test/*.test.cjs
node scripts/dom-accessibility-api-conformance/contract.cjs
bun scripts/dom-accessibility-api-conformance/contract.cjs
node scripts/dom-accessibility-api-conformance/archives.cjs
```

The archive gate verifies the file list, fresh and locked installs, named
ESM and CommonJS exports and strict DOM declarations under NodeNext and
bundler resolution. It runs the jsdom comparisons from both installs and
the Chrome checks from the npm install.

The same 60 cases run through all three controls and the VPM implementation.
They cover accessible names, descriptions, roles, visibility and direct
disabled state where supported. Browser bundles also exercise Testing
Library queries on a dialog, a changing action, a field with hidden help
and generated CSS text. The VPM bundle excludes the upstream module.

The intentional hidden-label difference is checked separately. Given a
button labelled by `<span hidden>Page <b hidden>three</b></span>` via its
ID, the controls return `Page` and VPM returns `Page three`. When just the
inner word is hidden, VPM omits it. See the
[hidden reference rules](https://www.w3.org/TR/accname-1.2/#computation-steps).

## Application comparison

The app at `0016f83a` has 137 frontend test files with role queries. Seven
focused files ran individually with Bun in an isolated frozen installation.
For the comparison run, the Testing Library DOM dependency resolved to a
test adapter that ran the packed VPM helper and the original 0.5.16 helper
on the same element and options, recorded disagreement and returned the
VPM result to the unmodified test. The 5,564 calls in this run all agreed.
Retry loops can change how many calls occur between runs.

| Surface | Tests passed | Calls compared |
| --- | ---: | ---: |
| WARML signup | 4 | 8 |
| Family growth | 7 | 42 |
| Notifications | 11 | 47 |
| Napkin reader | 49 | 1,636 |
| Scratchpad | 17 | 153 |
| Paper attempts | 28 | 229 |
| Contest registration | 53 | 3,449 |

The [timings](../../packages/vdom-accessibility-api/bench/results/README.md)
compare VPM with the site's 0.5.16 on batches of eight navigation links,
six form controls and five icon buttons in jsdom. Fixture construction,
module loading and assertions happen outside the timed region. Each
measurement includes style lookup and computing the current names. These
measurements do not estimate whole-suite speed or browser rendering time.
