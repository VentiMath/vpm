# Browser mock comparisons

Install both fixtures from the repository root with
`npm ci --prefix scripts/testing-library-conformance --ignore-scripts`
and `npm ci --prefix scripts/msw-conformance --ignore-scripts`.
Use Node and Bun for the contracts and Node with `--chrome` for the browser
checks. Set `CHROME_BIN` if the browser is outside its usual location.

## Request matching

`interceptors.cjs` compares the original MSW 2.7.5 route matcher before and
after substituting the URL helper. It checks origins, ports, search parameters,
fragments and encoded identifiers. It also compares 20 Fetch responses across
four HTTP methods against interceptors 0.37.6. The Chrome scene runs offline.

## Worker lifecycle

Run `handlers.cjs` on both runtimes to compare 100 synthetic HTTP handlers,
54 matching cases and 24 JSON responses with MSW 2.7.5. The method counts
reflect the application adapter. The request paths and records are examples.

Run `node scripts/msw-conformance/handlers.cjs --chrome` for the loopback
browser check. A fresh context compares upstream with its original script,
VPM with that same script, VPM with the independent script, and VPM without
service workers. The flow covers create, read, update, delete, encoded IDs,
query strings, concurrent responses, custom headers, missing records and
passthrough bodies. The VPM scenes also check duplicate starts, stop and
restart. A second tab checks that an inactive window still reaches the server.

## Application trial

A frozen Bun 1.5.0 checkout replaced the MSW imports in 19 handler modules
and the worker adapter. The 100 handlers comprise 55 GET, 13 POST, 18 PUT
and 14 DELETE registrations. Type checking, the production build, six
worker lifecycle tests and 20 related chart and dashboard tests passed.

We exercised the application adapter in Chrome on loopback with synthetic
records. For the 93 non-auth routes, the response status, status text,
content type and body matched MSW 2.7.5 with both worker scripts. The
matrix included 66 OK responses, 10 created records and 17 expected
not-found responses. The seven authentication handlers loaded but were
outside the request comparison. A separate flow covered simultaneous first
requests, preview URL rewriting, an encoded slash in a note ID, Unicode JSON,
update, deletion, the deleted record's 404 and a reload with a pre-existing
registration. These results are from a disposable checkout.

With the chart replacement held constant, replacing MSW removed 35 lock
records and added three (`vmsw`, `vmswjs-interceptors` and `vstatuses`).
The two integrations together took the root lockfile from 777 to 747
records. This is an install comparison, not an adoption count.

## Dispatch benchmark

[Measurements](../../packages/vmsw/bench/results) include both single
handler calls and a complete registration set. The latter uses
[synthetic routes](dispatch.cjs) and selects early, middle and late matches
for each method. Every registration is checked against the expected
response before relying on this workload. MSW uses its public
`getResponse` entry point. VPM uses the worker's dispatcher, which
indexes handlers by method and path depth once at setup and splits the
incoming path once per request. The application only needs a subset of
MSW's matching and response features.

With this distribution the full dispatch case took 7.74 versus 514.44
microseconds on Node and 2.39 versus 416.19 on Bun. This includes request
construction, handler selection, JSON creation and decoding. It excludes
initial registration, service worker messaging, network and UI work.

## Development boundary

We tested a second build with the [development guard](../../packages/vmsw#vite-integration)
around the adapter import. The production build went from 494 to 493
files. Neither the adapter nor VPM mock modules appeared in the generated
JavaScript. The previous lazy adapter chunk was 625,937 bytes before
compression. Vite still copied the standalone worker from the public
directory. The development startup, request and reload checks continued
to pass, as did type checking and all 26 focused tests.

## Release check

Use the committed-snapshot packer with `--family vmsw`. The release
includes `vmswjs-interceptors` and `vstatuses` and pins both archives from
the root package. Install the statuses comparison fixture as well as the
two fixtures listed above. The release checker runs the installed handler,
Fetch and status suites, then bundles the public entry points from the
consumer directory in Chrome. It also resolves `vmsw/mockServiceWorker.js`
through the package export map and exercises both service worker scripts
and the Fetch fallback on loopback.

## Combined application check

A second isolated trial used VentiMath at `82b9ad41` with the published
chart, HTTP and swipe pins and the DOM r2 preload. The checkout also used
the staged keyboard, mobile and worker packages. For this local Bun trial
only, the two helper URLs in the worker manifest pointed to the corresponding
unpublished tarballs. The runtime files were identical to the staged files.
The root lockfile went from 779 entries to 747. Type checking, a production
build and 304 focused tests in 40 files passed.

A separate Chrome comparison bundled the application adapter and all 19
handler modules. It used only temporary records on loopback. The seven
mock account routes covered registration, sign-in, token sign-in, refresh,
two lookups and an update. Five note requests covered creation, reading
Unicode text, updating, deletion and a subsequent 404.

Response status codes, reason phrases, new-token header presence and
selected response fields matched in four configurations. These were MSW
2.7.5 with its worker, VPM with the existing worker, VPM with its own
worker, and VPM using Fetch fallback. The comparison did not exercise
production authentication or compare generated token bytes.
