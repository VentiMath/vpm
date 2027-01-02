# Backend coverage

VPM covers the documented HTTP, Firebase and Google client APIs used by
VentiMath. Express 5.3.0, Router 2.3.0 and their request readers have independent
runtimes. The HTTP stack retains the attributed MIME catalog and character
mapping data. The Functions Framework runtime is independently implemented.
[Express and Router ship with Firebase Admin and Functions](INSTALLATION.md#firebase-admin-and-functions).
The [host and payments release](INSTALLATION.md#functions-host-and-payments) works with the published
[Firestore and Storage SDK group](INSTALLATION.md#firestore-and-storage-sdks).

## Functions install trial

Starting from the published Firebase group, the Functions Bun lockfile went
from **173 to 132 records** with the [VPM host](../packages/vfunctions-framework#google-buildpack-integration)
and **113** with [VPM Checkout and webhooks](../packages/vstripe#functions-cutover).
The production-only npm install went from 108 packages with the VPM host and
original Stripe SDK to **84 distinct VPM packages**. The [graph check](../scripts/stripe-conformance/production.cjs)
verified a public VPM URL for every installed package. This counts
production dependencies separately from TypeScript and development tooling.

After restoring the missing discovery helper in the build fixture, the isolated project passed all 210 Functions test files. Both install layouts
matched all 73 function endpoints and three parameters during CLI discovery.
The payment test ran the actual compiled handlers against synthetic services.
The [published pair](ADOPTION.md#functions-host-and-payments) awaits application adoption.

## SDK coverage

The historical SDK consumption snapshot below is VentiMath main `a7ce009f`, checked November 17,
2026, using `functions/package.json`, `functions/bun.lock` and actual source
imports. A lockfile upgrade is not evidence of installing a VPM replacement. Later image-release snapshots appear below; [ADOPTION.md](ADOPTION.md) is the consolidated adoption record.

## Implemented application paths

The independently implemented HTTP runtime now includes [Express 5.3.0](../packages/vexpress),
[Router 2.3.0](../packages/vrouter), [path-to-regexp 8.4.2](../packages/vpath-to-regexp),
[parseurl 1.3.3](../packages/vparseurl), [send 1.2.1](../packages/vsend),
[serve-static 2.2.1](../packages/vserve-static), [ms 2.1.3](../packages/vms),
[debug 4.4.3](../packages/vdebug), [statuses 3.0.0](../packages/vstatuses),
[http-errors 2.0.1](../packages/vhttp-errors), [encodeurl 3.0.1](../packages/vencodeurl),
[escape-html 1.0.3](../packages/vescape-html), [etag 2.0.0](../packages/vetag),
[fresh 3.0.0](../packages/vfresh), [ee-first 1.1.1](../packages/vee-first),
[on-finished 2.4.2](../packages/von-finished),
[finalhandler 2.1.1](../packages/vfinalhandler), [content-type 3.1.1](../packages/vcontent-type),
[media-typer 2.0.0](../packages/vmedia-typer), [type-is 3.0.0](../packages/vtype-is),
[negotiator 1.1.0](../packages/vnegotiator), [accepts 2.0.0](../packages/vaccepts),
[range-parser 2.0.0](../packages/vrange-parser), [vary 2.0.0](../packages/vvary),
[content-disposition 3.1.0](../packages/vcontent-disposition), [cookie 2.0.2](../packages/vcookie),
[mime-types 3.0.2](../packages/vmime-types),
[cookie-signature 1.2.2](../packages/vcookie-signature),
[merge-descriptors 2.0.0](../packages/vmerge-descriptors), [once 1.4.0](../packages/vonce),
[forwarded 0.2.0](../packages/vforwarded), [ipaddr.js 2.5.0](../packages/vipaddr),
[proxy-addr 2.0.8](../packages/vproxy-addr), [depd 2.0.0](../packages/vdepd),
[bytes 3.1.2](../packages/vbytes), [qs 6.17.2](../packages/vqs), [raw-body 3.0.2](../packages/vraw-body),
[body-parser 2.4.0](../packages/vbody-parser) and
[iconv-lite 0.7.3](../packages/viconv-lite). Statuses supplies its current API
and an explicit 2.0.2 compatibility entry so existing HTTP reason phrases and
error-constructor names remain stable. HTTP errors preserve strict status/property
rules and recognize genuine cross-realm Errors. ETag and freshness likewise
provide explicit legacy entries to preserve existing validators and 304 behavior.

The [signed cookie](../packages/vcookie-signature/test/verification.json),
[descriptor](../packages/vmerge-descriptors/test/verification.json),
[callback](../packages/vonce/test/verification.json),
[forwarded address](../packages/vforwarded/test/verification.json),
[IP address](../packages/vipaddr/test/verification.json),
[proxy policy](../packages/vproxy-addr/test/verification.json),
[warning](../packages/vdepd/test/verification.json),
[byte limit](../packages/vbytes/test/verification.json),
[request reader](../packages/vraw-body/test/verification.json) and
[body parser](../packages/vbody-parser/test/verification.json) records cover
the original suites and additional regression cases.
The complete offline integration gate passes 246 HTTP and six Functions Framework
startup checks on Node and Bun. The 40 installed archives pass 1,666 package tests
on Node and 1,663 on Bun with three runtime-specific skips, plus HTTP/callable adapters and
TypeScript consumers. Package-specific
conformance records retain earlier failures, intentional differences and benchmarks.

The [Functions Framework](../packages/vfunctions-framework) runtime passes the
5.0.2 and 5.0.5 suites on both runtimes. The [host trial](#functions-install-trial) also verified the installed launcher. Range parsing
and Vary provide current APIs plus legacy adapters for send, Express and CORS.

[Firebase Functions](../packages/vfirebase-functions),
[Firebase Admin](../packages/vfirebase-admin),
[Google Auth](../packages/vgoogle-auth-library),
[Firestore](../packages/vgoogle-cloud-firestore) and
[Cloud Storage](../packages/vgoogle-cloud-storage) have independent implementations
for the supported application APIs, backed by their caller tests and package
provenance. Their HTTP, authentication, GAX, gRPC and protobuf foundations are
also covered within the documented scopes.

This does not claim every upstream SDK export is implemented. Unused providers,
server/experimental transport exports, generated protocol data and retained
compatibility surfaces are identified separately in each package's provenance.
Benchmark improvements are local measurements, not measured production gains.

VentiMath now declares upstream Firebase Admin `^14.5.0` and Firebase Functions
`^7.4.0`. Its Functions source uses modular Admin imports such as `/app`, `/auth`,
`/firestore` and `/messaging`. The old Admin 12 namespace migration is no longer
the adoption blocker. Package release/consumption and application validation
remain separate work. Functions uses the VLX image release, VPM Google
HTTP and Storage helpers and the VPM protobuf group. See the [SDK trial](ADOPTION.md#firestore-and-storage-sdk-trial)
for the isolated client switch.

## Payment and image production dependencies

These are real backend dependencies omitted from the earlier HTTP/cloud
comparison inventory. The versions below describe the application's lockfile,
not a decision to recreate an older upstream release.

| Dependency | Locked version | Application use | VPM status |
| --- | --- | --- | --- |
| `stripe` | 17.7.0 | Checkout sessions and signed completion webhooks in `functions/src/payments.ts` | [vstripe](../packages/vstripe): 23.1.0 published with the Functions host, pending application adoption |
| `vlx` | 0.3.4 | TeX/page layout in `functions/src/problemPicture.ts` | [VLX](../packages/vlx) release adopted; `mathjax-full` removed from the Functions production dependencies |
| `vresvg` | 2.6.2 (`vlx-0.3.4` archive) | Shared rasterizer for problem pictures and handwritten pages | Independently built and adopted on application main `9e68efc4`; upstream resvg and its native binaries are removed. |
| `vpngjs` | 7.0.0 | Figure validation through `vlx/problem` | [Independent PNG reader](../packages/vpngjs), adopted through the VLX release; upstream `pngjs` remains a development comparison dependency |

The Stripe replacement covers Checkout session creation and raw-body snapshot
webhook verification, with Node/Bun controls against both SDK 23.1.0 and the
app's 17.7.0. It uses native Fetch and crypto and has no runtime package
dependencies. Other Stripe resource APIs and thin event notifications are outside
the checked app scope. Its default API version matches 23.1.0; adoption requires
reviewing that upgrade or explicitly retaining the app's chosen API version.
The app's webhook endpoint version and fulfillment logic are separate concerns.

The PNG reader has Node/Bun corpus controls and passes the app's unchanged image
tests with its module substituted. It validates figures and exposes decoded pixels;
it does not render TeX/SVG or replace resvg's rasterization stage.

Their dependencies belong in the backend inventory too. Optional native binaries
are platform artifacts, not automatically separate JavaScript rewrite projects.
A dependency may instead disappear when its caller is redesigned; that decision
needs caller evidence, not merely a package count.

### Image rendering and native dependencies

Application main `9e68efc4` uses VLX 0.3.4 and `vresvg` for both problem pictures
and handwritten writeups. Native `@resvg/resvg-js` and its optional platform
artifacts are removed. Those artifacts were builds of one renderer, not twelve
independent JavaScript rewrite projects.

The 0.3.4 geometry correction admits the 26,000-character page and the exact
8,192-item boundary without changing pixels. Version 0.3.6 accelerates the same
bounded rendering vocabulary using VPM's own portable scanner, streaming path
parsing and lossless PNG filtering. Unique pen paths no longer enter font caches,
and vertex boundaries are merged without repeated row sorting. No fonts, remote assets, native addon or
upstream renderer code are loaded. Browser math remains independent of raster
code. [Speed and peak-memory measurements](../packages/vresvg/bench/README.md)
report both improvements and the remaining handwriting gap against native resvg.

The app reported deployment in progress; this record verifies committed adoption,
not production completion. See [application evidence](ADOPTION.md#vlx-032-application-verification).

## Unified math rendering

[VentiLaTeX (VLX)](../packages/vlx), pronounced “Vee Ell Ex,” independently parses TeX and lays out browser formulas
and complete problem SVG/PNG pages, including prose, figures and choice grids.
All 28 unchanged application picture tests pass on Bun. Its local corpus audit
renders 8,470 math spans and 1,275 full normalized statements; that snapshot is
not a production-wide inventory or proof of visual equivalence. Fifty-three public
synthetic cases and page geometry/corruption checks run on Node 24 and Bun.

The separate November 3 frontend dump audit covers 99,635 expressions in 15,107
documents; all 99,184 accepted by the app's KaTeX baseline render in VLX. This is
frontend coverage, not a Discord picture migration. After verified repairs to 165 statements and two current rubrics, all 99,635
expressions render in unchanged VLX r4. This overlays only the repaired source
onto the original dump; historical rubric revisions remain preserved.

KaTeX 0.19.1 and MathJax 4.1.3 remain synthetic test controls. VLX reuses attributed font
outlines/metrics and the VPM PNG validator. Source now owns PNG rasterization; the historical 0.2.3 archive used native resvg;
it does not route between upstream math engines. Chrome theme, enlargement, reflow, keyboard and structured-MathML checks now pass.
Actual screen-reader/other-browser acceptance is still pending. The initial VLX 0.2.3 adoption replaced KaTeX/MathJax callers. Later image releases are described above and in the adoption record; committed adoption is not a fresh production-deployment check. The
[VLX release](INSTALLATION.md#vlx-math-rendering) supplies immutable archives with
the VPM PNG dependency pinned.

## Reading progress correctly

The [comparison fixture](../scripts/consumers/package.json) is a reproducible
HTTP/cloud test baseline. It is not a complete inventory of VentiMath's backend.
The package atlas now combines current Functions production roots with that
historical comparison graph, and retains frontend work separately. A newer built
replacement completes the package family even when an old lockfile version is
shown. That is implementation coverage, not application adoption.

`form-data` 2.5.5 remains in the historical fixture; neither current app lockfile
contains `form-data`. Current upload callers use native `FormData`/`Blob`, and
VPM's Fetch callers use supported-runtime facilities. Its legacy helpers do not
need separate replacement packages for those paths. A still-retained upstream
Fetch 3 branch can contain `formdata-polyfill`; it disappears with the caller
cutover, not by changing the historical fixture alone.

See [application adoption](ADOPTION.md) for installed VPM artifacts and the
[comparison catalog](../IMPROVEMENTS.md) for implementation evidence. Recheck the
actual application manifests, lockfiles and imports before claiming backend
completion or marking an available package as in use.

See [release readiness](RELEASE-READINESS.md) for the distinction between implemented scope, independent code, publication and app acceptance.
