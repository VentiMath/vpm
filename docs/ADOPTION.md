# Application adoption

Building a replacement, releasing it and adopting it are separate milestones.
Adoption here means a VPM artifact is reachable from VentiMath's committed
production dependencies. It does not prove that every installed module reaches
the production bundle or that the corresponding commit has been deployed.

See [release readiness](RELEASE-READINESS.md) for unpublished packages and their remaining gates.

## Functions host and payments

VentiMath main now installs the VPM Admin and Functions SDKs. Starting from
that lockfile, an isolated [host and payments switch](INSTALLATION.md#functions-host-and-payments)
took Functions from **173 to 113** lock records and from **165 to 109**
distinct names. The production npm install resolved all 84 distinct packages
from public VPM URLs. All 210 test files passed once the build fixture copied
the discovery helper required by the build script. The original fixture
also failed on the unchanged application.

Both install layouts matched 73 endpoints, three parameters and all other
manifest fields during Firebase CLI discovery. The [public archive checks](../scripts/release-verification/2027-01-01-functions-framework.json)
used local requests and synthetic payments. Staging and deployment are separate.

## Modular Firebase web trial

Switching only the [web registry](INSTALLATION.md#modular-firebase-web-app)
took the site from **683 to 678** lock records. Type checking and all 19
targeted test files passed. A separate VPM Firestore import guard passed
its three tests and the production build. The [published archives](../scripts/release-verification/2027-01-01-firebase-app.json)
passed 12 Chrome reload phases per package manager with synthetic accounts.

## Firebase Admin and Functions trial

An isolated application copy with the [published SDK pair](INSTALLATION.md#firebase-admin-and-functions)
and the original Functions Framework 5.0.2 passed type checking, compilation
and all 210 Functions test files. Its Bun lockfile fell from 292 records to
173 and from 268 distinct names to 165. This trial started from the merged
protobuf setup. The Firestore-only trial below used the same baseline.

Firebase CLI 15.13.0 matched all 73 endpoint definitions, three parameters
and the remaining manifest fields on both Bun and production-only npm
installs. Node 24 and Bun 1.5.0 exercised the installed HTTP host, callable
preflights, signing-key rotation, Auth, messaging, Storage and Firestore
through local services. These results cover the release trial. Application
adoption and cloud deployment are tracked separately.

## Firestore and Storage SDK trial

The [six-package release](INSTALLATION.md#firestore-and-storage-sdks) passed
an isolated Functions trial starting from the merged protobuf configuration.
The Bun lock went from 292 records to 222 and from 268 distinct package names
to 210. All 210 test files passed, along with type checking, build and loading
73 endpoint definitions. Both fresh and frozen npm and Bun installs passed.
The four combinations of runtime and package layout produced matching
results on 23 Firestore operations and 25 decoded requests. Both direct
Storage and Firebase Admin buckets produced verifiable default and V4 read
signatures. These were offline tests using synthetic credentials.

## Firestore gRPC trial

VentiMath main adopted the four protobuf overrides. The [client trial](INSTALLATION.md#firestore-grpc-client)
then reduced the isolated Functions lock from 292 records to 286. Both
installed layouts matched all 23 Firestore results and 25 decoded requests.
The public pins passed typecheck, build and 210 Functions test files.
These checks use synthetic data and a local server.

## Storage and Firestore trial

Adding the [six overrides](INSTALLATION.md#storage-and-firestore-helpers)
to the XML trial reduced Functions lock records from 307 to 302. The four
groups delivered 37 distinct archives. Locked Bun and production-style npm
installs both passed the installed caller checks on Node and Bun. Typecheck,
build and all 210 Functions test files passed in the isolated checkout.
Google Auth browser conversion was exercised separately from server usage.

## Storage XML trial

The [XML release](INSTALLATION.md#storage-xml) passed all 210 Functions test
files, typecheck and build on an isolated copy of the same app revision as the
[helper trial](#storage-and-functions-trial). Substituting the complete reader
for the standalone number override kept the total at 307 lock records. The
three release groups together account for 31 distinct installed VPM archives.
The npm production-style install and locked Bun install passed the same
multipart, pagination, metadata, error decoding and handler-loading checks.
These checks used synthetic responses. No production traffic was measured.

## Storage and Functions trial

VentiMath Functions at `132ebcdd` passed a frozen Bun install, typecheck,
build and all 210 test files in an isolated checkout with the published
[seven helpers](INSTALLATION.md#storage-and-functions-helpers) and
[Google HTTP](INSTALLATION.md#google-http) overrides. Together they reduced
the Functions lockfile from 326 to 307 entries. A production-style npm install
also passed CLI, module loading, XML, Storage and HTTP checks with synthetic data.
Removing the unused Functions override for `@babel/code-frame` left all 307
resolved records unchanged. The clean trial passed all 210 test files again.
Application adoption is tracked separately.

A second trial on the same commit added six local archives. These are
unpublished candidates. The frozen install, build, typecheck and 210 test
files passed again, with 307 lock entries. A fresh production-style npm install
and a subsequent `npm ci --omit=dev` also passed the Storage, Firebase Admin
and Firestore checks on Node 24. The packed XML trial covered parser 5.12.0
with builder 1.3.1 on Bun and parser 5.12.2 with builder 1.3.4 on npm.

- [XML helper tests](../scripts/xml-helpers-conformance/README.md) exercised
  vxml-naming, vis-unsafe, vnodable-entities and vpath-expression-matcher
  together in the ESM parser and builder. A CommonJS bundle embeds its own
  helpers, so the override trial alone cannot demonstrate a runtime change there.
- [Storage](../scripts/mime-conformance/README.md) used vmime for 13 upload and
  13 compose cases. The JavaScript extension defaults change with mime 4.
- [Firebase Admin and Firestore](../scripts/deep-equal-conformance/README.md)
  exercised vfast-deep-equal for app reuse, snapshots, queries and transforms.

## Google HTTP trial

An isolated copy of VentiMath Functions at `0c4d9b66` used the six
[published overrides](INSTALLATION.md#google-http). The frozen Bun install,
typecheck, build and all 209 test files passed. The lockfile stayed at 326
records. Thirteen upstream names left and eighteen VPM names entered, including
private dependencies alongside other callers' existing upstream copies.
Google GAX retained node-fetch 3.3.2. A production-style npm install also
passed the loopback checks with the newer SDKs listed in the
[verification record](../scripts/release-verification/2027-01-01-google-http.json).
Application adoption and deployment are separate.

## JWT stack trial

An isolated copy of VentiMath main at `5570ebcb` used the two
[JWT overrides](INSTALLATION.md#jwt-stack). The site lock resolved from
683 to 677 entries. That check covered dependency resolution only.
Functions went from 326 to 320, passed a frozen install, type checking and
build, and passed all 209 test files with and without the overrides.

The Bun lock includes both standalone gtoken and Google's bundled signer.
An npm production install resolved Firebase Admin 14.7.0 and Google Auth
Library 11.4.1 with only the bundled signer. Both installations passed offline
verification and signing checks. The [verification record](../scripts/release-verification/2027-01-01-jwt.json)
includes public hashes. Adoption and deployment are still separate steps.

## Vite 8 build trial

VentiMath main at `5570ebcb` has adopted all five public Vite overrides
and converted the editor stylesheets from Sass to CSS.

VentiMath main at `4e4f649e` uses the published Tailwind adapters and
typography plugin. The following checks used the [public Vite group](INSTALLATION.md#vite-8-build-group)
in an isolated copy of that revision. The results cover a trial before adoption.

* [vpostcss](../scripts/postcss-conformance) handled CSS processing, URL
  rewriting and source maps. The site dropped its stale PostCSS peer
  and picocolors override. Functions still needs vpicocolors.
* [vpicomatch, vfdir and vtinyglobby](../scripts/vite-files-conformance)
  handled Vite file exclusions and development discovery. The trial removed the
  editor Sass dependency first. Parcel watcher glob filters and custom
  string-valued Vite assetsInclude rules can request an unsupported
  picomatch method, `makeRe`.
* [vrolldown-pluginutils and vdetect-libc](../scripts/vite-react-conformance)
  covered module filters and native binding selection. Native CSS and
  source maps ran on macOS. Linux binding checks used simulated hosts.

The trial reused vsource-map-js, vminimatch, vbrace-expansion and
vbalanced-match. Converting 16 editor stylesheets to plain CSS took the
root lockfile from 729 to 682 records. With the six replacements and
their helpers, the count was 683. Both trials passed a frozen Bun 1.5.0
install, type checking and 32 focused tests. Both matched all 975
production output paths and SHA-256 hashes from the unchanged build.

## December 31 application update

VentiMath main at `8b101891` uses `vkeycode`, `vmobile-detect`, `vmsw`,
`vky`, `vreact-apexcharts`, `vreact-swipeable`, `vlodash`, `vqs`, `vprismjs`
and a `vscheduler` override. The test environment uses `vjsdom` r2. The root
lockfile fell from 776 to 740 entries. The site provides fallbacks for
`AbortSignal.any` and `String.prototype.toWellFormed` on older WebKit.

## December 31 mock and contest helpers

An isolated checkout of that revision installed the [three public pins](INSTALLATION.md#mock-accounts-and-contest-version-ids)
and dropped `@types/crypto-js`. The root lockfile fell from 740 to 739
entries. Type checking, a production build, 393 focused tests in 50 files
and 11 source checks passed. Chrome reproduced the control responses for
seven account requests and five note requests with each worker setup and
the Fetch fallback. These checks used synthetic data and local requests.
VentiMath main adopted all three pins and dropped the old type package
in `ab2d7a74`.

## Tailwind build adoption

On `ab2d7a74`, an isolated install of the [published Tailwind packages](INSTALLATION.md#tailwind-build-and-typography)
passed the frozen install, typecheck, 12 source checks and production build.
All 975 build files matched the upstream adapters with the same typography
plugin and native aspect ratio. The root lockfile shrank from 739 entries
to 729. Removing the old `@jridgewell/gen-mapping` and `@jridgewell/trace-mapping`
overrides left all 729 package records unchanged. VentiMath adopted the group in `19aeb255`.

The earlier trial on `8b101891` restored the scratch pad's 16:9 ratio at
three widths and two pixel densities. The same 598 focused tests passed
on main and with the new pins. Both runs had one failure in a handwriting
test whose media query mock lacked event listeners. Adding listener support
to the mock fixed that test in both configurations.

## December 31 site helper trial

The [published helper pins](INSTALLATION.md#site-helpers) passed a production
build and typecheck in an isolated VentiMath checkout. The site switched 73
Lodash importers and two settings imports. The root lock went from 776 to
770 records. Express still installed qs and its types transitively.

Across 421 emitted JavaScript files, the total before compression fell by
101,703 bytes. The same five of 570 focused tests failed on both builds.
Two calendar cases relied on the year and three dialogs expected a global
CSS namespace. See the [verification record](../scripts/release-verification/2026-12-31-site-helpers.json)
for the installation checks and measured scope.

## December 31 navigation trial

A clean copy of VentiMath at `44fc80e8` used the [public navigation pin](INSTALLATION.md#react-popper-navigation).
All 12 Chrome comparisons matched. The Bun lockfile went from 777 to 775
records. Both remaining imports from `history` were type-only. Using
`Location<unknown>` from React Router and a string pathname removed one
more record without changing the emitted JavaScript.

The [verification record](../scripts/release-verification/2026-12-31-vreact-popper.json)
covers the production build, focused tests and a missing CSS global in a
separate shell test on both the original and candidate installations.
The trial does not establish adoption on main.

## December 31 integrated editor trial

The [r2 editor archives](INSTALLATION.md#tiptap-editor-hosts) passed all 19 editor tests
and typechecking in an isolated copy of VentiMath at `50252a12`. The
[trial](../scripts/release-verification/2026-12-31-vtiptap-react-r2.json)
replaced 13 upstream records with 12 VPM records. The lockfile went from 777
to 776 entries, with one shared editor model and no ProseMirror tables.
Adoption on main remains a separate step.

## December 30 Tiptap host trial

A clean copy of `bfcaf1c0` combined [the React and PM hosts](INSTALLATION.md#tiptap-editor-hosts)
and both VPM cursors with StarterKit r2. The lock went from 784 to 777 entries.
Typechecking, 112 editor assertions and the [Chrome trial](../scripts/release-verification/2026-12-30-vtiptap-react.json)
passed. This records an isolated trial. The app commit still used the upstream hosts.

## December 30 icon and picker trials

A clean copy at `bb968f17` passed typechecking and 40 focused tests with the
[three r2 archives](../scripts/release-verification/2026-12-30-icons-pickers-r2.json).
These releases are available for adoption. The Apple checks used simulated iOS controls.

## December 30 StarterKit revision 2

The [r2 trial](../scripts/release-verification/2026-12-30-vtiptap-starter-kit-r2.json)
replaced six upstream entries one for one. Main at `bb968f17` still uses the
first kit. Revision 2 needs only a new URL and lockfile.

## December 29 Tiptap extensions

VentiMath main adopted [16 VPM extensions](INSTALLATION.md#tiptap-extensions)
at `efc0397d` and [vtiptap-starter-kit](INSTALLATION.md#tiptap-starterkit)
at `fd76d9d0`. SimpleEditor uses the kit’s built-in Heading and Horizontal
Rule. The original eight disabled extensions no longer appear in the lock.
The [isolated switch](../scripts/release-verification/2026-12-29-vtiptap-starter-kit.json)
removed 15 lockfile entries overall. This records main, with no deployment check.

## December 21 VLX

Site and Functions at `0016f83a` both pin VLX 0.3.8. [VLX 0.3.10](INSTALLATION.md#vlx-math-rendering)
includes Fraktur, Dirac notation, additional operators and diagrams. Supply
edition-specific `referenceText` for external theorem citations.
Update both pins and the sibling
`vresvg` URL in Functions together. The application upgrade is tracked separately.

## December 20 Firebase clients

At `9d3feb22` the traveler upload uses modular Firebase Storage. The
[verified Storage release](INSTALLATION.md#modular-storage) can replace that
import independently of Auth. In a local application copy, the same seven upload
cases passed with Firebase Auth and with `vfirebase-auth`. Both used synthetic
users and a local endpoint. The [Auth release](INSTALLATION.md#modular-auth)
also passed seven local traveler scenarios with the original Firebase Storage
client. The two packages can be adopted separately. Direct Google and Apple
browser flows still require staging checks with real accounts.

## December 19 releases

At `6f6b02df`, the site still pins perfect-scrollbar 1.5.6 and type-fest
4.40.0. The [new VPM pins](INSTALLATION.md#desktop-scrolling-and-nested-update-types)
passed a combined site typecheck in an isolated copy. The desktop component
also passed Chrome checks for route changes, scroll callbacks and cleanup.
The declaration package covers all 29 direct PartialDeep imports.
[Public archive checks](../scripts/release-verification/2026-12-19.json)

## December 16 release pins

VentiMath main at `323c9a5d` still resolves the earlier revisions in the left column.
The [installation guide](INSTALLATION.md) gives the new URLs.

| Pinned in VentiMath | Verified release | What to check |
| --- | --- | --- |
| `vlx-0.3.7` | `vlx-0.3.8` | Retry a blocked renderer import and check equation layout. Update the site and Functions, including the sibling `vresvg` URL. |
| `dnd-18.0.1` | `vhello-pangea-dnd-18.0.1-r2` | Drag cards across Scrumboard columns and check keyboard focus. |
| `vreact-i18next-18.0.1` | `vreact-i18next-18.0.1-r2` | Use both translation pins and check greetings with optional names. |
| `vmui-material-9.5.0-r3` | `vmui-material-9.5.0-r4` | Update all 22 pins. Check Escape during IME composition and tints on selected or hovered controls. The resolver maps are unchanged. |
| `vmaterial-react-table-3.2.1-r4` | `vmaterial-react-table-3.2.1-r5` | Use Material r4 peers. Check saved path searches and multi-column grade sorting. |

[Published asset checks and source commits](../scripts/release-verification/2026-12-16.json)

## VLX application verification

Application-side confirmation reports VLX 0.3.6 merged and deployed at `fa274faf`.
It uses the shared in-house `vresvg` for problem pictures and handwritten pages;
native resvg is removed. Renderer performance and memory evidence are recorded
[in vresvg](../packages/vresvg/bench/README.md).

VLX 0.3.7 adds Napkin’s implication and large logical operators. VentiMath main
uses this version for both the site and Functions. The commands share the SVG,
MathML, direct React and copy paths.

The earlier application-side report for PR #455 at `b7d73475` verifies the 0.3.2 release
assets against SHA256SUMS. At that review point, the PR changed only the
frontend and Functions manifests and lockfiles. Its actual manifest changes are
frontend 0.3.1 → 0.3.2 and Functions 0.2.3 → 0.3.2; the reported rendering
comparison uses 0.2.3 as its control.

For 1,260 real problem statements, including 156 with choices, the report finds
byte-identical `renderDocument` HTML and identical problem PNG dimensions.
PNG differences are reported as antialiasing: a median 6.1% of pixels differ,
at most 10.5%, with no channel differing by more than 96/255. One statement
errors in both versions. This does not claim byte-identical PNGs or error-free
rendering of every source statement.

The combined Node HTML-plus-PNG workload takes **24.6 seconds versus 12.8
seconds**, about **1.92× the time**. This is an application-reported regression,
not a separated measurement of HTML rendering, rasterization or PNG encoding.
Profiling those stages on the same corpus remains a follow-up; earlier synthetic
raster benchmarks do not supersede this result.

A deploy-style npm installation of Functions succeeds and renders. Chrome on
a real problem page shows 44 math elements without page errors; copying the
statement produces TeX with delimiters. Lint, both typechecks and preflight pass,
as do Functions' 193/193 and the site's 457/457 test files. These are reported
branch checks, not a confirmed merge or production deployment.

**resvg remains an application dependency.** VLX 0.3.2 owns its problem-picture
rasterization, but `functions/src/writeupPicture.ts` still calls
`@resvg/resvg-js` for handwritten writeup SVGs. That import was independently
confirmed in application source. Repinning VLX does not eliminate this caller or
its native platform binaries; the atlas must keep them outstanding.

## Motion r2 application verification

The application-side report for PR #454 at `48d8d5d7` confirms installation of
`motion-14.7.0-r2`, with CalendarAppView passing 8/8 tests, PoweredByLinks passing
13/13 and the full site suite passing 457/457 files. Lint, typechecks and
preflight also pass. These are reported application results, separate from the
isolated checks run in VPM.

On the public 404 page in Chrome, animated elements reach the same final state
as upstream Motion 12.20.5, with no page errors. Signed-in pages have not been
compared in Chrome; final-state equality does not establish identical animation
timing or intermediate frames.

GitHub confirms PR #454 is open and unmerged at that head. This establishes a
verified adoption branch, not adoption on application main or a deployment.
The atlas keeps its merged dependency status separate from this branch evidence.

## Dependency removal on November 18, 2026

Application main `211e2186` removes styled-components, the unused Redoc API-docs
viewer and their dependency chain. Its manifest and lockfile no longer contain
styled-components, css-to-react-native or the vcss-to-react-native override.
The converter was installed but never executed by the app; its only importer
was styled-components' native entry. No converter bug caused the removal.

The VPM converter and helpers remain implemented and tested. They should not be
counted as currently adopted merely because an earlier app revision installed
them. Redoc service/SSR checks for vdecko, veventemitter3 and vclassnames remain
valid historical compatibility evidence, but the removed viewer is no longer an
active VentiMath caller. The proposed url-template work is therefore deferred
unless another current caller establishes a need. This is a main-branch dependency
check, not a production-deployment assertion.

## Earlier adoption baseline

Verified November 8, 2026 against application main `e14f4023`, using its frontend
and Functions manifests, lockfiles and relevant imports:

| Package family | Committed release | Caller or adoption limit |
| --- | --- | --- |
| Three calendar packages | `calendar-7.1.3-r5` | Calendar page; independent renderer and DST fixes are adopted. |
| clsx, Stylis and 13 Emotion packages | `styling-11.14.1` | App styling aliases and resolved dependencies. |
| Five Floating UI packages and tabbable | `floating-0.27.20-r2` | Tiptap documentation example. Other upstream Floating UI copies remain for MUI/Radix; no bundle-wide removal is claimed. |
| VLX and vpngjs | `vlx-0.2.3` | Shared frontend math and Functions' Discord problem pictures. |
| TanStack Query core and React adapter | `tanstack-5.105.3-r3` | Application fetching, caching and mutations; original import name retained. |
| hello-pangea-dnd | `dnd-18.0.1` | Scrumboard dependency cutover. |
| Radix Dropdown Menu and its VPM closure | `radix-dropdown-2.2.1` | Dependency pin/override adopted; this alone does not establish an active application menu. |
| Autosuggest and its helpers | `autosuggest-10.1.0-r2` | Navigation search; original import names retained. |
| Stylis RTL middleware and CSSJanus | `stylis-plugin-rtl-2.1.1` | Theme RTL middleware; CSSJanus is pinned inside the release. |

The package atlas derives its **IN USE** gradient from resolved adoption, rather
than a manually maintained total. Green means built, yellow partial work,
purple unnecessary and red not started. Implementation, dependency adoption,
actual caller use and deployment remain distinct.

The shared frontend math component imports `InlineMath`, `DisplayMath`,
`MathText` and `preloadMath` from `vlx/react`. Functions' `problemPicture.ts`
loads `pngSize` and `renderProblemPng` from `vlx/problem`; its manifest and lock
resolve the same 0.2.3 release. The previous claim that Discord still used
MathJax described an older application commit. The version includes equation
references, but version adoption alone does not mean the app calls that API.
VoiceOver/NVDA and Safari/Firefox acceptance remains open; see
[VLX accessibility evidence](../packages/vlx/ACCESSIBILITY.md).

The Functions backend still consumes upstream Firebase Admin and Firebase
Functions, not VPM archives. The Admin modular-import migration is complete;
VPM SDK adoption remains separate. [Backend coverage](BACKEND.md) records the
implemented application contracts. [Installation](INSTALLATION.md) records the
release pins and verification procedures.

## Where VentiMath uses TanStack

Checked November 8, 2026 against application main `e14f4023`:

| Library | Actual application use | VPM status |
| --- | --- | --- |
| Query | The root `QueryClientProvider` supplies fetching, caching and mutation state. Callers include calendar, notifications, campus-quest, contest data and many other screens. | Main pins `tanstack-5.105.3-r3` under the original `@tanstack/react-query` name. This is committed adoption, not a deployment check. |
| Table | `src/components/data-table/DataTable.tsx` wraps Material React Table 3.2.1. Its only current screen callers are `ProductsTable` and `OrdersTable`; both use `mock/ecommerce/*` endpoints. | Main still resolves upstream react-table 8.20.6 and table-core 8.20.5. This is a template-screen dependency, not the contest/problem-table engine. |
| Virtual | Installed through Material React Table. No app source sets `enableRowVirtualization` or `enableColumnVirtualization`. | The independent VPM core and React adapter are built and tested, but not released or adopted. |
| Store | A dependency of current Table 9.3.1; the installed Table 8 stack has no direct Store dependency. | `vtanstack-store` is built and tested as an upgrade prerequisite, not an app-used replacement yet. |

The shared DataTable exposes sorting, filtering, pagination, grouping, selection,
column ordering/pinning and faceted values. These are library capabilities of
the two template callers; their presence does not establish use by a math or
contest workflow. Query adoption must not be conflated with adoption of the
Table/Virtual/Store packages.

`vtanstack-table-core` now independently covers that flat-table runtime contract,
with current 9.3.1 and app 8.20.5 controls. The unchanged MRT runtime passes
synthetic browser comparisons. `vtanstack-react-table` now also covers the
current v9 hooks and the app’s v8 adapter contract, including exact React 19.3.1
archives, hydration and strict type comparisons. Its [three-package release](INSTALLATION.md#tanstack-table) contains the adapter,
core and Store. Application adoption remains separate work.
The app remains on upstream Table.

App PR #421 was still open when its head `77b3abac` was checked. It replaces
those template screens with `/apps/math-resources` and `/apps/contest-season`,
plus detail routes, retaining the shared DataTable and flat rows. Its exact
column functions and DataTable options pass isolated upstream/VPM browser checks
for undefined-last sorting, custom sort/filter callbacks, select/multi-select,
facets, grouping and page selection. Synthetic equivalents are permanent VPM
regressions. This is verification of a pending caller migration, not proof of a
merged PR or application adoption. The three-package Table release is now public.

`vmaterial-react-table` independently implements that same flat DataTable and
custom toolbar contract. Its exact archives and 37 caller snapshots are verified
against MRT 3.2.1, including actual Chrome control actions. It is available in the
[Material React Table release](INSTALLATION.md#material-react-table); adoption
has not been verified. Its independent markup and the omitted editing,
nested-header/data, resizing and virtualization APIs are documented in its
[package README](../packages/vmaterial-react-table/README.md).

## Ky HTTP client

The site previously used Ky 1.8.1. An [isolated application trial](../scripts/ky-conformance/README.md#site-trial)
verified both API factories on `vky/legacy`. Import the client, errors and
types from this entry and update the module mocks as well. It preserves
`prefixUrl`, positional hooks and readable error responses. The root entry
uses the Ky 2 contract. [vky, vreact-apexcharts and vreact-swipeable](INSTALLATION.md#charts-http-and-swipe-gestures)
passed type checking and a production build together on a local checkout
of main at `82b9ad41`. The [focused test results](../scripts/release-verification/2026-12-31-charts-http-swipe.json)
also record the vjsdom r2 preload required for the Messenger tests. The
application still used the upstream packages at that revision.

## Keyboard, scrollbars and mock API

The [three public dependencies](INSTALLATION.md#keyboard-shortcuts-mobile-detection-and-development-mocks)
passed a combined typecheck and production build on a disposable copy of
`a0ab6236`. The root lockfile dropped from 776 records to 744. Chrome
checked seven account requests and five note requests using local test data.
The [results](../scripts/release-verification/2026-12-31-keyboard-mobile-mocks.json)
describe a trial. Main still used the original packages at that revision.

### Combined trial with local candidates

On the same revision, a second trial added the staged `vjwt-decode`,
`vuuid/v4`, `vcrypto-js`, `vcapacitor-core` and `vcapacitor-app` entries.
Both sides used the vjsdom r2 CSS preload. The same 393 focused tests
passed in 50 files with coverage off. Type checking, a production build
and the loopback worker comparison passed. With that preload the control
had 777 root lock records and the combined trial had 746.

Bun tried to fetch the unpublished nested Core URL. The local trial used
the same Core archive via a local override and changed only the App
dependency reference. The runtime bytes matched the staged manifest.
Native Capacitor dependencies stayed installed. Physical iOS and Android
checks are outstanding. The two Capacitor packages remain unpublished.

## Handwritten-page renderer release

`resvg-2.6.2` is published from VPM `fff4905f`, with `vresvg` 2.6.2 and a pinned
`vpngjs` 7.0.0 archive. Public-URL npm/Bun installs, checksums, original import
alias, CJS/ESM, Node/Bun PNGs and TS7 checks passed. The unchanged writeup caller
at app `f79f2ffe` passes its two tests and 18 synthetic page cases on Bun and
Node-targeted transpilation. No private handwriting or app source is published.

The app's committed main `9e68efc4` uses both archives from `vlx-0.3.4` and
no longer installs native resvg. Version 0.3.6 supplies the performance update;
repin both sibling URLs with no rendering-option change. Deployment completion
has not been independently verified.

[Current measurements](../packages/vresvg/bench/README.md) include balanced
fresh-process Node/Bun calls, the unchanged application SVG composer, and native
resvg with font discovery disabled. Memory figures are desktop process peaks,
not a measured Cloud Functions concurrency limit. Handwriting remains slower
than native; this is not a universal performance-parity claim.

## Direct PNG reader and fixture writer

[vpngjs-7.0.0](https://github.com/VentiMath/vpm/releases/tag/vpngjs-7.0.0) supersedes
the earlier incorrectly named standalone release. The runtime introduced in
VPM `a02f9a11` is unchanged; the corrected release adds bounded RGBA8 construction and synchronous writing to
the independent reader, covering the historical-importer fixture without an npm
writer. Public URL bytes, fresh/frozen npm/Bun `vpngjs` installs, installed
source hashes, Node/Bun writer controls and TypeScript 7 checks pass. The actual
unchanged local-file fixture passes at app `fa274faf`; this is not a full-app test
or a claim that the new direct pin has been adopted.

Use the `vpngjs` dependency/import name and the
[installation pin](INSTALLATION.md#png-reader-and-fixture-writer). Preserve the
historical importer's 32-million-pixel / 16-MiB read bounds explicitly. Older
VLX/resvg sibling reader archives and the renderer encoder remain unchanged.
The app-side handoff carries the pin, SHA256, API limits and benchmark size/noise
tradeoffs. Direct adoption and removal of upstream PNG declarations remain app
work.

## Four additional frontend release scopes

The November 23 publication batch adds `vnotistack-3.0.2`,
`vreact-i18next-18.0.1` (including `vi18next`), `vreact-hook-form-7.92.0`
(including `vhookform-resolvers` and `vzod`) and `vdate-fns-4.4.0`.
[Installation pins](INSTALLATION.md#notifications-translations-forms-and-date-utilities)
retain VPM direct dependency names. App adoption is pending; no application
source or production configuration was changed by the release work.

Source package suites pass 69 tests on Node 24.22.1 and Bun 1.4.4. Exact archives
pass public entry/type and consumer checks, including Chrome notifications,
language/resource switching, form validation/submission and the unchanged MUI
date-time picker. Date comparisons cover six time zones. The refreshed private
app audits at `f9482ea6` retain translation parity and the documented 15 Zod 3/4
note-default differences; private source is not shipped.

Release readiness remains scoped: custom notification transitions, translation
rich-text/network plugins, dynamic field arrays, Zod internals and non-English
date locales remain excluded. MUI's own date-fns imports need explicit resolver
mapping to `vdate-fns`. The app must verify its routes, forms and language changes
when adopting these packages.

## Material consumer release

[vmui-material-9.5.0](https://github.com/VentiMath/vpm/releases/tag/vmui-material-9.5.0)
publishes the 100-component application subset and complete 22-package runtime
closure. All archives and resolver manifests match their public SHA256 records;
fresh/frozen npm and Bun installs, 363 runtime exports, strict TypeScript 7 and
shared dependency identity pass. The component gate covers 61 contract groups on
Node/Bun and 56 production plus five development Chrome groups. The initial
serial run was intentionally resumed with two independent browser fixtures at a
time; all groups completed, with identical runtime/declaration/metadata hashes
across candidates. Only the Material README changed before the final packing.

The committed VentiMath snapshot `f9482ea6` passes full typecheck/build and the
same 196 dialog/search/theme tests against baseline and packed candidate. Public
sign-in/404 routes preserve visible text, control semantics, focus and page width
with external requests/writes blocked. Signed-in routes and non-Chrome browsers
remain for app acceptance. This release does not change the application checkout
or deploy it. [Pins and resolver guidance](INSTALLATION.md#material) preserve VPM
package names and keep the styling/theme dependency instances shared.

### Material adoption corrections

`vmui-material-9.5.0-r2` repairs VPM's missing `OverridableComponent` and
`transitions` type exports, development icon IDs, and the TypeScript/Bun resolver
maps. Paths contain declarations first and executable fallbacks second; both
resolvers are tested with npm Material deliberately available as a fallback.
`vmaterial-react-table-3.2.1-r4` uses VPM Material/Emotion for runtime imports,
public types and peers, including matching ESM theme types for toolbar sx.

On an isolated export of VentiMath adoption commit `71606503`, the candidate
passes the complete typecheck, production build, 39/39 WAMO tests (four failed
on the original release), and all 466 site test files. These are local consumer
checks; the application branch was not edited, merged or deployed.
The table browser gate checks 37 paired caller snapshots plus actual control
actions against npm MRT, with VPM Material furnishing the candidate's provider
and controls. Current scope and remaining browser acceptance are unchanged.

`vmui-material-9.5.0-r3` fixes Popper's `transition` contract. Review of the
VentiMath adoption found that the calendar event and note reminder pickers, which
stay on npm `@mui/x-date-pickers` 8.7.0, opened a popup with no visible calendar:
Popper told its render-function child the placement but not `TransitionProps`, so
the picker's Grow never entered. Popper now supplies them and keeps the panel
until that child has exited. The release gate opens the npm DatePicker and
DateTimePicker in Chrome on npm Material and on VPM Material and requires the
same result. [Verification](../scripts/mui-material-conformance/release-r3-verification.json).
Modifiers, `popperOptions`, `popperRef` and the root slot remain unimplemented.

## Firestore transport trial

The [published overrides](INSTALLATION.md#firestore-transport) reduced the
previous isolated Functions trial from 302 to 292 lock records. All 210
test files passed, along with typecheck and build. On Node and Bun, both
installation layouts matched 23 Firestore workflow results and 25 decoded
requests against a loopback control. This trial kept the SDK loader and
both GAX branches. [Service definition setup](../packages/vprotobufjs/bench/isolated/README.md)
remains slower than the pinned protobuf.js 7 comparison.

The follow-up trial started from Functions main at `ec967ac8`, which already
includes the earlier four SDK groups. Its 302 lock records fell to 292 with
the published protobuf pins and 286 with the additional
[local gRPC client group](../scripts/google-codecs-conformance#client-only-candidate).
Each configuration passed typecheck, build and all 210 Functions test files.
The client group is still unpublished.
