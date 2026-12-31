# VPM improvements

A central record of what VPM changes, why those changes matter, and the evidence
behind them. Comparisons use the specific upstream versions below. They do not
imply that every VPM package is faster, that upstream packages are insecure, or
that these replacements have already improved application performance.

Benchmark reports with `schemaVersion: 2` use separate processes for each timed
implementation, balanced process order and independent identical-source controls.
Earlier same-process performance differences are provisional, particularly small
ones; they are not corrected by subtracting a fixed percentage. See the
[measurement method](docs/DEVELOPMENT.md#replacing-a-package).

SDK and UI rewrites are scoped to the APIs used by applications. Google Auth,
Firestore, Firebase Admin/Functions, Cloud Storage and the other completed entries
identify their independent application contracts in package provenance. GAX's
application runtime is independent; unused administration/long-running-operation
compatibility and generated protocols remain separately attributed. Passing
upstream tests or changing dependency names alone does not establish an
independent implementation.

[Backend coverage](docs/BACKEND.md) distinguishes completed application contracts
from actual adoption and the remaining payment/image dependencies. The historical
HTTP/cloud fixture is not the whole backend.

`vgrpc-js` now independently implements the public GAX/Firestore client. Its
server, internal compatibility and experimental exports remain upstream-derived
and are explicitly separated in its provenance. Transpiling TypeScript alone
does not change implementation classification.
`vobject-hash`, `vordered-map` and `vfunctional-red-black-tree` now have no VPM
runtime callers: GAX owns its JSON descriptor cache, gRPC Channelz owns its numeric
registry and Firestore owns its persistent snapshot index. Those retained
packages are marked unnecessary for the current graph, not independently rewritten.

## Latest stable upgrade roadmap

Latest stable upstream versions set the compatibility target. Backend and
frontend consumers determine the API scope and order of work; runtime facilities
are reused where they satisfy those requirements. The comparison versions below
record verified coverage, including older application compatibility; they do not
establish parity with every upstream API. The roadmap records known gaps, not a
completed freshness audit of the entire catalog.

Work follows the application's backend and frontend dependency paths, building
foundations before their callers. Backend coverage reaches HTTP handling and
Firebase services; frontend work includes shared rendering and styling helpers.
Two rules decide what is built at all:

- **One version per package family.** Only the latest stable version is built;
  callers move up to it. A built newer replacement also completes older versions
  still present in a lockfile, which the caller upgrade then removes.
- **Unused means unnecessary.** A dependency no caller path needs is eliminated,
  not rebuilt, as with the `side-channel`, `lodash.*`, `ajv` and `readable-stream`
  families already removed.

The Google authentication stack was checked against npm's `latest` tags on
October 29, 2026. Its HTTP, metadata, logging and core authentication caller paths
now have current comparison targets:

| Order | VPM package | Verified comparison baseline | Latest stable target |
| --- | --- | --- | --- |
| Suite verified | vemotion-babel-plugin | @emotion/babel-plugin 11.13.5; its 130 tests (two pinned by name) and Emotion's runtime suite compiled with it | [@emotion/babel-plugin 11.13.5](https://www.npmjs.com/package/@emotion/babel-plugin), checked November 1, 2026 |
| Suite verified | vemotion-styled | @emotion/styled 11.14.1; Emotion's suite under React 16 and 18 with the complete VPM Emotion stack in place of the originals, and its declarations with React 18.3 and 19 types under the configured TypeScript 7 compiler | [@emotion/styled 11.14.1](https://www.npmjs.com/package/@emotion/styled), checked November 1, 2026 |
| Suite verified | vemotion-react | @emotion/react 11.14.0; Emotion's suite under React 16 and 18 with it in place of the original, and its declarations with React 18.3 and 19 types under the configured TypeScript 7 compiler | [@emotion/react 11.14.0](https://www.npmjs.com/package/@emotion/react), checked November 1, 2026 |
| Suite and differential verified | vemotion-cache | @emotion/cache 11.14.0; Emotion's suite under React 16 and 18, 10,000 generated styles with matching CSS/state/distinct warning text in development and production (including VentiMath's RTL and `@layer` configurations), and its declarations under the configured TypeScript 7 compiler | [@emotion/cache 11.14.0](https://www.npmjs.com/package/@emotion/cache), checked November 1, 2026 |
| Suite verified | vemotion-is-prop-valid | @emotion/is-prop-valid 1.4.0; Emotion's development suite with the complete VPM stack and documented exceptions | [@emotion/is-prop-valid 1.4.0](https://www.npmjs.com/package/@emotion/is-prop-valid), checked November 1, 2026 |
| Suite verified | vemotion-use-insertion-effect-with-fallbacks | @emotion/use-insertion-effect-with-fallbacks 1.2.0; Emotion's suite under React 16 and React 18, and its declarations under the configured TypeScript 7 compiler | [@emotion/use-insertion-effect-with-fallbacks 1.2.0](https://www.npmjs.com/package/@emotion/use-insertion-effect-with-fallbacks), checked November 1, 2026 |
| Suite and differential verified | vemotion-serialize | @emotion/serialize 1.3.3; Emotion's development suite with the complete VPM stack and documented exceptions, 20,000 generated style arguments with identical results in development and production, and its declarations under the configured TypeScript 7 compiler | [@emotion/serialize 1.3.3](https://www.npmjs.com/package/@emotion/serialize), checked November 1, 2026 |
| Suite verified | vemotion-utils | @emotion/utils 1.4.2; Emotion's development suite with the complete VPM stack and documented exceptions, and its declarations under the configured TypeScript 7 compiler | [@emotion/utils 1.4.2](https://www.npmjs.com/package/@emotion/utils), checked November 1, 2026 |
| Suite verified | vemotion-sheet | @emotion/sheet 1.4.0; Emotion's development suite with the complete VPM stack and documented exceptions, and its declarations under the configured TypeScript 7 compiler | [@emotion/sheet 1.4.0](https://www.npmjs.com/package/@emotion/sheet), checked November 1, 2026 |
| Suite verified | vemotion-hash | @emotion/hash 0.9.2; Emotion's development suite with the complete VPM stack and documented exceptions | [@emotion/hash 0.9.2](https://www.npmjs.com/package/@emotion/hash), checked November 1, 2026 |
| Suite verified | vemotion-memoize | @emotion/memoize 0.9.0; Emotion's development suite with the complete VPM stack and documented exceptions | [@emotion/memoize 0.9.0](https://www.npmjs.com/package/@emotion/memoize), checked November 1, 2026 |
| Suite verified | vemotion-unitless | @emotion/unitless 0.10.0; Emotion's development suite with the complete VPM stack and documented exceptions | [@emotion/unitless 0.10.0](https://www.npmjs.com/package/@emotion/unitless), checked November 1, 2026 |
| Suite verified | vemotion-weak-memoize | @emotion/weak-memoize 0.4.0; Emotion's development suite with the complete VPM stack and documented exceptions | [@emotion/weak-memoize 0.4.0](https://www.npmjs.com/package/@emotion/weak-memoize), checked November 1, 2026 |
| Suite and differential verified | vstylis | stylis 4.4.0; its 113 tests, and identical trees and output over 12 stylesheets and 20,000 generated inputs | [stylis 4.4.0](https://www.npmjs.com/package/stylis), checked November 1, 2026 |
| Application scope | vtanstack-react-query | Independent hooks; mounted public-API comparisons with 5.105.3 | [Contract and evidence](packages/vtanstack-react-query/README.md) |
| Application scope | vtanstack-query-core | Independent cache, requests and mutations; long-timer regressions retained | [Contract and evidence](packages/vtanstack-query-core/README.md) |
| App scope independently implemented | vfullcalendar-react | @fullcalendar/react 7.1.3; mounted app-shaped comparisons, 11 lifecycle/event checks, real-browser selection/drag/resize/layout, date/feed regressions and TypeScript 7 | [@fullcalendar/react 7.1.3](https://www.npmjs.com/package/@fullcalendar/react), checked November 1, 2026 |
| Caller paths verified | vfullcalendar-core | @fullcalendar/core 7.1.3 and the copy of its JSON feed request that @fullcalendar/react 7.1.3 bundles; requests and results against a recording server | [@fullcalendar/core 7.1.3](https://www.npmjs.com/package/@fullcalendar/core), checked November 1, 2026 |
| Suite and time zones verified | vfull-ui-headless-calendar | @full-ui/headless-calendar 7.1.3 on temporal-polyfill 1.0.1; its vitest suite, and every IANA zone around every offset change from 1840 to 2100 against the runtime's own time zone data | [@full-ui/headless-calendar 7.1.3](https://www.npmjs.com/package/@full-ui/headless-calendar), checked November 1, 2026 |
| Caller paths verified | vfirebase-functions | 351 selected application-contract assertions; HTTP, callable, schedules, task queues, Firestore triggers and deployment manifests | [firebase-functions 7.4.0](https://www.npmjs.com/package/firebase-functions), checked November 2, 2026 |
| Application scope complete | vfirebase-admin | firebase-admin 14.5.0; 1,801 selected original tests, application/server and identity-audit callers, App Check verification/replay | [firebase-admin 14.5.0](https://www.npmjs.com/package/firebase-admin), checked November 3, 2026 |
| Application scope independently implemented | vgoogle-cloud-firestore | @google-cloud/firestore 9.4.0; 213 cross-SDK fixtures, 14 Listen fixtures, 36 focused checks and identical local gRPC results directly and through Firebase Admin 14.5.0 | [Contract and evidence](packages/vgoogle-cloud-firestore/README.md), checked November 3, 2026 |
| Wire behavior verified | vgoogle-cloud-firestore-api | @google-cloud/firestore-api 0.7.1 on google-gax 6.14.0; generated suite, local gRPC wire log and results for every call shape | [@google-cloud/firestore-api 0.7.1](https://www.npmjs.com/package/@google-cloud/firestore-api), checked October 31, 2026 |
| Runtime dependency eliminated | vfunctional-red-black-tree | Retained 1.0.1 reference; Firestore owns its independent persistent snapshot index | [functional-red-black-tree 1.0.1](https://www.npmjs.com/package/functional-red-black-tree), checked October 31, 2026 |
| Caller paths verified | vfast-deep-equal | fast-deep-equal 3.1.3; Firestore 9.4.0 document, query and transform equality | [fast-deep-equal 3.1.3](https://www.npmjs.com/package/fast-deep-equal), checked October 30, 2026 |
| Application runtime verified | vgoogle-gax | Independent google-gax 6.14.0 Firestore calls, retries, streams, paging and REST; retained administration/LRO compatibility is explicit | [google-gax 6.14.0](https://www.npmjs.com/package/google-gax), checked November 2, 2026 |
| Caller paths verified | vopentelemetry-api | @opentelemetry/api 1.10.0; SDK 3.0.0 and gax 6.14.0 tracing helpers | [@opentelemetry/api 1.10.0](https://www.npmjs.com/package/@opentelemetry/api), checked October 30, 2026 |
| Caller paths verified | vgrpc-js | @grpc/grpc-js 1.14.7; gax 6.14.0 / Firestore 9.4.0 local HTTP/2 callers | [@grpc/grpc-js 1.14.7](https://www.npmjs.com/package/@grpc/grpc-js), checked October 30, 2026 |
| Runtime dependency eliminated | vordered-map | Retained @js-sdsl/ordered-map 4.4.2 reference; gRPC owns its numeric registry | [@js-sdsl/ordered-map 4.4.2](https://www.npmjs.com/package/@js-sdsl/ordered-map), checked October 30, 2026 |
| Caller paths verified | vgrpc-proto-loader | @grpc/proto-loader 0.8.1 runtime API; gax 6.14.0 and Firestore 9.4.0 local gRPC callers | [@grpc/proto-loader 0.8.1](https://www.npmjs.com/package/@grpc/proto-loader), checked October 30, 2026 |
| Caller paths verified | vlodash.camelcase | lodash.camelcase 4.3.0; proto-loader 0.8.1, google-gax 6.14.0 and Firestore 9.4.0 method aliases | [lodash.camelcase 4.3.0](https://www.npmjs.com/package/lodash.camelcase), checked October 30, 2026 |
| Caller paths verified | vjwks-rsa | 4.1.0 API and Firebase Admin 14.5.0 token callers; retained 3.2.2 / Admin 12.7.0 coverage | [jwks-rsa 4.1.0](https://www.npmjs.com/package/jwks-rsa), checked October 30, 2026 |
| Complete | vgoogle-logging-utils | 2.1.1, plus adapted 0.0.2 coverage | [google-logging-utils 2.1.1](https://www.npmjs.com/package/google-logging-utils) |
| Caller paths verified | vnode-fetch | 2.7.0 API; Gaxios 7.1.3/8.3.2 transport checks against node-fetch 3.3.2 | [node-fetch 3.3.2](https://www.npmjs.com/package/node-fetch), scoped to tested callers |
| Complete | vgaxios | 8.3.2 API; Google Auth 10.6.1/11.3.2 callers | [gaxios 8.3.2](https://www.npmjs.com/package/gaxios) |
| Complete | vgcp-metadata | 9.2.3 API; Google Auth 10.6.1/11.3.2 callers | [gcp-metadata 9.2.3](https://www.npmjs.com/package/gcp-metadata) |
| Core caller paths verified | vgoogle-auth-library | 11.3.2; selected credential and token APIs | [google-auth-library 11.3.2](https://www.npmjs.com/package/google-auth-library) |
| Caller paths verified | vproto3-json-serializer | proto3-json-serializer 4.1.0; gax 6.14.0 fallback and Firestore 9.4.0 schemas with protobuf 7/8 | [proto3-json-serializer 4.1.0](https://www.npmjs.com/package/proto3-json-serializer), checked October 30, 2026 |
| Application runtime verified | vprotobufjs | Independent protobuf.js 8.8.1 application runtime; proto-loader 0.8.1, GAX 6.14.0 and Firestore 9.4.0 with stock controls | [protobuf.js 8.8.1](https://www.npmjs.com/package/protobufjs), checked November 2, 2026 |
| Caller paths verified | vlong | long 5.3.2; protobuf.js 8.8.1/7.6.6, proto-loader 0.8.1 and google-gax 6.14.0 integer paths | [long 5.3.2](https://www.npmjs.com/package/long), checked November 1, 2026 |
| Runtime dependency removed | vobject-hash | Retained object-hash 3.0.0 comparison package; GAX now owns its JSON cache | [object-hash 3.0.0](https://www.npmjs.com/package/object-hash), checked October 30, 2026 |
| Caller paths verified | vgoogle-cloud-storage | @google-cloud/storage 8.4.0; object and signing operations, Firebase Admin 12.7.0 factory | [Storage 8.4.0](https://www.npmjs.com/package/@google-cloud/storage), checked October 30, 2026 |
| Caller paths verified | vmime | mime 4.1.2; Storage 8.4.0 upload/compose callers using mime 3.0.0 | [mime 4.1.2](https://www.npmjs.com/package/mime), checked October 30, 2026 |
| Caller paths verified | vfast-xml-parser | fast-xml-parser 5.11.2; Storage 8.4.0 multipart callers | [fast-xml-parser 5.11.2](https://www.npmjs.com/package/fast-xml-parser), checked October 30, 2026 |
| Caller paths verified | vfast-xml-builder | fast-xml-builder 1.3.1; parser 5.11.2 and Storage 8.4.0 callers | [fast-xml-builder 1.3.1](https://www.npmjs.com/package/fast-xml-builder), checked October 30, 2026 |
| Caller paths verified | vnodable-entities | @nodable/entities 3.1.0; parser 5.11.2 and Storage 8.4.0 callers | [@nodable/entities 3.1.0](https://www.npmjs.com/package/@nodable/entities), checked October 30, 2026 |
| Caller paths verified | vpath-expression-matcher | path-expression-matcher 1.6.2; parser 5.11.2, builder 1.3.1 and Storage 8.4.0 callers | [path-expression-matcher 1.6.2](https://www.npmjs.com/package/path-expression-matcher), checked October 30, 2026 |
| Caller paths verified | vxml-naming / vis-unsafe | xml-naming 0.3.0, is-unsafe 2.0.2; parser 5.11.2, builder 1.3.1 and Storage 8.4.0 callers | [xml-naming](https://www.npmjs.com/package/xml-naming), [is-unsafe](https://www.npmjs.com/package/is-unsafe), checked October 30, 2026 |
| Caller paths verified | vanynum / vstrnum | anynum 1.0.1, strnum 2.5.1; fast-xml-parser 5.11.2 and Storage 8.4.0 multipart XML | [anynum](https://www.npmjs.com/package/anynum), [strnum](https://www.npmjs.com/package/strnum), checked October 30, 2026 |
| Caller paths verified | vhtml-entities | html-entities 2.6.0; Storage 8.4.0 ApiError decoding | [html-entities 2.6.0](https://www.npmjs.com/package/html-entities), checked October 30, 2026 |
| Caller paths verified | vretry / vasync-retry | retry 0.13.1, async-retry 1.3.3; Storage 8.4.0 multipart retry methods | [retry](https://www.npmjs.com/package/retry), [async-retry](https://www.npmjs.com/package/async-retry), checked October 30, 2026 |
| Caller paths verified | vyocto-queue / vp-limit | Queue 1.2.2, limiter 7.3.3; Storage 8.4.0 batches replacing p-limit 3.1.0 | [yocto-queue](https://www.npmjs.com/package/yocto-queue), [p-limit](https://www.npmjs.com/package/p-limit), checked October 30, 2026 |
| Caller paths verified | vpromisify / vprojectify | Both 6.2.1; Storage 8.4.0 wrappers and request decoration | [promisify](https://www.npmjs.com/package/@google-cloud/promisify), [projectify](https://www.npmjs.com/package/@google-cloud/projectify) |
| Caller paths verified | vpaginator | 7.2.0; Storage 8.4.0 listing APIs | [@google-cloud/paginator 7.2.0](https://www.npmjs.com/package/@google-cloud/paginator) |
| Caller paths verified | vduplexify | 4.1.3; Storage 8.4.0 and google-gax 6.14.0 streams | [duplexify 4.1.3](https://www.npmjs.com/package/duplexify) |
| Complete | vretry-request | 9.1.0; Cloud Storage 8.4.0/google-gax 6.14.0 caller paths | [retry-request 9.1.0](https://www.npmjs.com/package/retry-request) |
| Caller paths verified | vteeny-request | 11.1.1 upstream suite and Storage 8.4.0 callbacks/downloads/multipart uploads | [teeny-request 11.1.1](https://www.npmjs.com/package/teeny-request) |
| Complete | vstream-events | 1.0.5; teeny-request 11.1.1 and current Storage/gax callers | [stream-events 1.0.5](https://www.npmjs.com/package/stream-events), used by teeny-request 11.1.1 |
| Complete | vagent-base | 9.0.0 API, current ESM proxy caller and retained 7.1.4 coverage | [agent-base 9.0.0](https://www.npmjs.com/package/agent-base), required by current http-proxy-agent 9.1.0 |
| Caller paths verified | vhttp-proxy-agent | 9.1.0 upstream suite; teeny-request 11.1.1/Storage 8.4.0 callers replacing 7.0.2 | [http-proxy-agent 9.1.0](https://www.npmjs.com/package/http-proxy-agent) |

Firebase Admin **14.5.0** requires `jwks-rsa ^4.0.1`, Google Auth 11, and optional
Storage 8 / Firestore 9. Firebase Functions **7.4.0** permits Admin 14. These npm
manifests were checked October 30, 2026. The `vjwks-rsa` 4.1.0 API and Admin 14 JWKS/App Check
callers now pass against upstream controls on Node 24 and Bun. `vlodash.camelcase` now covers the 4.3.0 method-name conversion used by
`@grpc/proto-loader` 0.8.1. `vgrpc-proto-loader` now covers its runtime API with
those VPM foundations and actual Firestore calls. `vgrpc-js` now covers the
1.14.7 transport with `vgrpc-proto-loader` as its sole external runtime dependency
and an independently written public GAX/Firestore client, verified November 2. Its Channelz numeric registry is independently implemented; the upstream targets were
checked October 30, 2026. `vopentelemetry-api` now covers the zero-dependency
`@opentelemetry/api` 1.10.0 API, including current SDK interoperability and actual
gax tracing helpers. `vgoogle-gax` now covers 6.14.0 itself with nine VPM runtime
dependencies, checked Firestore 9.4.0 callers and native REST transport. Those
latest targets were checked October 30, 2026. `vfast-deep-equal` now covers 3.1.3 with verified Firestore equality callers.
Firestore no longer needs `vfunctional-red-black-tree`; an independent internal
index preserves listener ordering, change indexes and earlier snapshots. `vgoogle-cloud-firestore-api` now covers the
generated `@google-cloud/firestore-api` 0.7.1 clients on the VPM gax stack,
checked October 31, 2026. `vgoogle-cloud-firestore` now covers Firestore 9.4.0,
the version Firebase Admin 14 uses, on that package and the VPM gax stack
instead of the older API package and second gax stack 9.4.0 pins, checked
October 31, 2026.

`vfirebase-admin` independently implements its documented application scope
against `firebase-admin` 14.5.0, checked November 3, 2026. VentiMath uses its app,
auth, Firestore, Storage and messaging (`sendEachForMulticast`) APIs; the VPM
replacement routes those APIs through VPM dependencies. Two upstream
dependencies are eliminated: `@firebase/database-compat` and its Realtime
Database and websocket tree serve only `getDatabase()`, which VentiMath never
calls, and `@fastify/busboy` only parses `multipart/mixed` responses, which no
Admin 14 API requests. VentiMath main `0f2ef94b` now uses upstream Admin 14.5.0
and modular imports; the old Admin 12 namespace migration is already addressed.
`vfirebase-functions` covers the documented Functions 7.4.0 application APIs on
`vfirebase-admin`. These are completed VPM implementation paths, not an application
cutover. Stripe, MathJax, resvg and PNG processing remain outside this HTTP/cloud
work. `vpngjs` now implements the app-used synchronous reader; Stripe, MathJax
and resvg still have no VPM replacements. The [backend inventory](docs/BACKEND.md) records
those remaining roots and current consumption evidence.

Admin 12's older Storage, GAX and `form-data` branches remain historical comparison
evidence, not separate work when no current caller needs them. Both current app
lockfiles omit `form-data`; native FormData/Blob cover the app's upload usage.

VentiMath has migrated its calendar to v7 imports and adopts all three packages
from the `calendar-7.1.3` release. The new `calendar-7.1.3-r2` release independently
implements the app-used React renderer, alongside the already independent date
engine and JSON feed runtime. Adopting that new renderer requires a release URL
and lockfile update; the earlier adapted artifact remains immutable. See
[adoption evidence](docs/ADOPTION.md) and the explicit package scope below.
TanStack Query follows: `vtanstack-query-core` and `vtanstack-react-query` cover
the application-facing APIs used from 5.105.0. Their independent implementations
replace the former adapted builds; adoption requires aliases/import changes and
consumer checks. Unused TanStack APIs are explicitly outside their contract.
Emotion, MUI's styling engine, comes next, deepest first: `vstylis` covers
stylis 4.4.0, written for VPM against stylis's tests and a differential
comparison rather than retained from the published build. Emotion 11.14 pins
stylis 4.2.0; its suite passes with 4.4.0, the version VentiMath already
installs.
Emotion's own packages follow on it: first the leaves
`vemotion-hash`, `vemotion-memoize`, `vemotion-unitless` and
`vemotion-weak-memoize`, then `vemotion-sheet`, `vemotion-utils`,
`vemotion-serialize`, `vemotion-is-prop-valid` and
`vemotion-use-insertion-effect-with-fallbacks`, then `vemotion-cache` on
vstylis, `vemotion-react` and `vemotion-styled`, completing Emotion's runtime,
and `vemotion-babel-plugin`.
SDK upgrades and actual adoption of VPM
packages require separate installation and application verification; changing an
SDK version does not automatically install VPM replacements.

The Gaxios upgrade now uses native fetch for ordinary calls, with explicit stream,
redirect, size and deadline handling. Node agents, proxies and client certificates
use the VPM transport. A general node-fetch 3 package alias remains disabled;
the exercised caller paths do not require one.

Google Auth 11 is the direct target; implementing versions 9 and 10 first is not
a prerequisite. Its current manifest uses gaxios, gcp-metadata,
google-logging-utils, jws, base64-js, and ecdsa-sig-formatter. It no longer depends
on gtoken. Existing `vgtoken` work remains useful for older callers, while its own
latest stable 8.0.0 compatibility remains unverified. The `json-bigint` 1.0.0
dependency of current gcp-metadata still matches the existing comparison baseline.
`vgoogle-auth-library` uses four VPM dependencies; native Base64 conversion and
VPM JWS verification remove the other two helpers. Dedicated external-provider
suites and live cloud deployment remain outside its verified scope.

`vagent-base` now covers 9.0.0, including structural delegation and the current
ESM proxy caller. `vhttp-proxy-agent` covers the 9.1.0 ordinary forwarding API
and verifies teeny-request 11.1.1/Storage 8.4.0 callers still using 7.0.2. Automatic
Negotiate and `onProxyAuth` are explicitly unsupported; the optional native
Kerberos helper is omitted. These features were not found in application calls.
`vteeny-request` now covers the 11.1.1 callback/download API and actual Storage
multipart uploads, using four VPM dependencies throughout. It uses `vnode-fetch`
on Node 24 and Bun for Node streams and proxy agents; a node-fetch 3 alias is
still unnecessary for these caller paths.

Recheck stable versions when each step begins. Updates need pinned upstream
conformance and consumer tests, types, benchmarks, and documented intentional
differences before their latest-version parity is considered complete. Existing
version-scoped integration aliases remain limited to their tested baselines.

## Package comparison

| VPM package | Compared with | Main improvements |
| --- | --- | --- |
| [vtabbable](packages/vtabbable) | tabbable 6.5.1 | Independent focus eligibility and tab order; correct form-owned radio groups, inert shadow/slot inheritance and nested legend exemptions; traversal-local radio lookup. |
| [vhoist-non-react-statics](packages/vhoist-non-react-statics) | hoist-non-react-statics 3.3.2 | Independent zero-dependency static hoisting; safe prototype-named fields, nearest inherited descriptors, iterative traversal and no classification getter execution. |
| [vuse-sidecar](packages/vuse-sidecar) | use-sidecar 1.1.3 | Independent React 19 sidecar loading and registration queues; no tslib/detect-node-es. Isolated caches, cancelled stale loads, handled failures, per-registration cleanup and safe render-prop publication. Actual nested scroll-lock caller and packed consumers verified. |
| [vget-nonce](packages/vget-nonce) | get-nonce 1.0.1 | Independent nonce accessor with shared CJS/ESM state, typed reset and no dependencies. Original stylesheet caller and clean archive/browser consumers verified; no demonstrated speed improvement. |
| [vreact-style-singleton](packages/vreact-style-singleton) | react-style-singleton 2.2.3 | Independent React 19 stylesheet factories using vget-nonce, without tslib. Fix dynamic CSS updates, unbalanced cleanup and direct server calls; unchanged scroll-lock callers verified. |
| [vreact-remove-scroll-bar](packages/vreact-remove-scroll-bar) | react-remove-scroll-bar 2.3.8 | Independent React 19 body scrollbar compensation with vreact-style-singleton and no tslib. CSS-option parity, nested locks, hydration, body-owned cleanup, constants-only entry and actual scroll-lock caller verified. |
| [vreact-remove-scroll](packages/vreact-remove-scroll) | react-remove-scroll 2.7.2 | Independent React 19 scroll isolation with document-scoped listeners and weak event identity. Preserves nested locks, portals, shards and lazy sidecars; fixes stale wheel decisions, touch reversal and overwritten refs/handlers. VPM dependencies only. |
| [varia-hidden](packages/varia-hidden) | aria-hidden 1.2.6 | Independent DOM isolation without tslib. Per-attribute ownership, idempotent undo, exact restoration, safe markers and invalid-target handling; actual Radix menus and Chrome focus behavior verified. |
| [vradix-react-context](packages/vradix-react-context) | @radix-ui/react-context 1.3.0 | Independent context/scope factories; shape-aware provider memoization fixes stale keys, stable composed scopes avoid identity churn. React 19, zero runtime dependencies beyond its peer; built, unreleased and unadopted. |
| [vradix-react-use-callback-ref](packages/vradix-react-use-callback-ref) | @radix-ui/react-use-callback-ref 1.1.5 | Stable callbacks publish targets only on commit; React 19 insertion effects remove the fallback dependency. |
| [vradix-react-direction](packages/vradix-react-direction) | @radix-ui/react-direction 1.2.0 | Independent React 19 direction provider/hook; unchanged public behavior, shared CJS/ESM context and actual RovingFocus keyboard controls. No runtime dependencies beyond React. |
| [vstripe](packages/vstripe) | stripe 23.1.0 (app controls: 17.7.0) | Independent Checkout/webhook APIs; native Fetch/crypto, bounded responses and exact-byte signatures; no runtime dependencies. |
| [vpngjs](packages/vpngjs) | pngjs 7.0.0 | Independent app-used synchronous PNG reader: complete static formats/Adam7, bounded inflation, strict chunk structure and CRC checks. Matches 162 valid corpus images and actual app pixel tests. Bounded RGBA8 fixture construction/writing now covers the importer test too; no stream API. Standalone release supports direct adoption. |
| [vradix-react-use-controllable-state](packages/vradix-react-use-controllable-state) | @radix-ui/react-use-controllable-state 1.3.0 | Pure controlled reducers; commit-only notifications; stable setters; React 19.2 support. |
| [vorderedmap](packages/vorderedmap) | orderedmap 2.1.1 | Independent persistent schema map: linear bulk edits, lazy large-map lookup index, private storage, own-key import, safe prototype-named output and empty-key renaming. Current/app ProseMirror callers, differential edits and exact archives verified. [Measurements](packages/vorderedmap/bench/results/README.md). |
| [vprosemirror-model](packages/vprosemirror-model) | prosemirror-model 1.25.12 | Independent schema/document/DOM model with persistent boundary-based replacement, strict positions/slice depths and own-key attributes. All 311 upstream contracts, 2,000 differential edits, real Tiptap app/current controls and packed browser/type consumers verified. [Measurements](packages/vprosemirror-model/bench/results/README.md). |
| [vprosemirror-transform](packages/vprosemirror-transform) | prosemirror-transform 1.12.5 | Independent reversible edit steps, mirrored mapping and schema-aware range fitting over the VPM model. Current mark-restoration semantics, strict serialized positions and own-key step registration. All 248 upstream contracts, 3,000 differential editor operations, Tiptap current/app controls and packed browser/type consumers verified. [Measurements](packages/vprosemirror-transform/bench/results/README.md). |
| [vprosemirror-state](packages/vprosemirror-state) | prosemirror-state 1.4.4 | Independent state, transactions, selections and plugin fields over the VPM model/transform. Strict serialized positions, own-key props and precomputed plugin hooks. All 35 upstream contracts, 3,000 deterministic edits, Tiptap app/current controls and packed browser/type consumers verified. View implementation remains separate. [Measurements](packages/vprosemirror-state/bench/results/README.md). |
| [vprosemirror-commands](packages/vprosemirror-commands) | prosemirror-commands 1.7.2 | Independent editing commands, mark options, command composition and base keymaps over the VPM editor graph. All 134 upstream contracts, 500 deterministic command sequences, current/app Tiptap controls and packed browser/type consumers verified. Correctly splits after wrapper-removing deletion. [Measurements](packages/vprosemirror-commands/bench/results/README.md). |
| [vreact-autosuggest](packages/vreact-autosuggest) | react-autosuggest 10.1.0 (current and app pin) | Independent controlled navigation-search widget with custom input/popup rendering, keyboard, mouse, focus and ARIA checks. Uses three existing VPM helpers; removes the Promise shim and prop-types runtime. Composition and empty-section corrections. Incremental typing retains first-result highlighting and keyboard selection. Available with its helpers in [autosuggest-10.1.0-r2](docs/INSTALLATION.md#navigation-autosuggest); adoption separate. [Measurements](packages/vreact-autosuggest/bench/results/README.md). |
| [vstylis-plugin-rtl](packages/vstylis-plugin-rtl) | stylis-plugin-rtl 2.1.1 (current and app) | Independent in-place AST middleware over vcssjanus; avoids a second Stylis engine and reparsing. Preserves node identity, respects lifted noflip rules, and fixes nested rules missed by the app layer wrapper. [Measurements](packages/vstylis-plugin-rtl/bench/results/README.md). |
| [vzod](packages/vzod) | zod 4.6.7; app 3.24.3 | Custom predicates protect CLI callbacks and stop dependent checks on failure. Independent zero-dependency schema interpreter for forms and recursive presentation documents, with inferred types and the VPM resolver. 34 unchanged app schemas checked; cyclic/deep inputs and prototype keys handled explicitly. Zod 4 optional/default behavior is documented. Construction is faster; reused valid/recursive parsing remains slower. Full upstream APIs and private schema protocol are outside scope. [Measurements](packages/vzod/bench/results/README.md). Built; release/adoption pending. |
| [vdate-fns](packages/vdate-fns) | date-fns 4.4.0; app 4.1.0 | Independent zero-dependency local date arithmetic, English formatting/parsing and relative timestamps for live callers and unchanged MUI date pickers. Bounded token cache; calendar-day versus elapsed-time semantics preserved across DST and current BC rules. Six-zone comparisons, actual picker browser edits, types and packed installs. en-US/plain-Date scope; other locales and the full date-fns API are not claimed. [Measurements](packages/vdate-fns/bench/results/README.md). Built; release/adoption pending. |
| [vi18next](packages/vi18next) | i18next 27.1.1; app 25.0.1 | Independent zero-dependency translation engine for live app bundles and unchanged React adapters. 74,628 app comparisons across 183 bundles match current/app outputs. Own-property resource lookup, isolated writes, bounded nesting, consistent key presence and corrected nested diagnostics. Resource-only application scope; backend/plugin ecosystems and full type inference are excluded. [Measurements](packages/vi18next/bench/results/README.md). Built; release/adoption pending. |
| [vreact-i18next](packages/vreact-i18next) | react-i18next 18.0.1; app 15.4.1 | Independent React 19.3 hooks/provider for 160 app hook imports. Stable parent rerenders, subscription cleanup, shared pending namespace loads and request-isolated SSR; no unused HTML parser. Current/app/VPM engine comparisons, browser lifecycle, types and pinned packed closure verified. SSR performance is near upstream; see [measurements](packages/vreact-i18next/bench/results/README.md). Built for documented app scope; release/adoption pending. |
| [vjwt-decode](packages/vjwt-decode) | jwt-decode 4.0.0; app 3.1.2 | Independent zero-dependency token JSON decoding. Native base64/UTF-8 and an ASCII path avoid a percent-escaped intermediate string; segment selection avoids splitting the signature. Current named and legacy default imports, Unicode/errors, browser behavior, types and packed installs verified. The app caller is mock authentication; decoding does not verify signatures. [Measurements](packages/vjwt-decode/bench/results/README.md). Built; release/adoption pending. |
| [vreact-popper](packages/vreact-popper) | react-popper 2.3.0 with @popperjs/core 2.11.8 | Independent horizontal-navigation render props over existing VPM Floating. Portals, RTL, clipping, arrows, scrolling and lifecycle checked; scaled clipping and React 19 StrictMode failures in the control are explicitly corrected. Latest-only async updates and ref/observer cleanup preserve focus. Full custom modifier/usePopper engine is outside app scope. [Measurements](packages/vreact-popper/bench/results/README.md). Built; release/adoption pending. |
| [vmui-private-theming](packages/vmui-private-theming) | @mui/private-theming 9.5.0 | Independent React context/nested theme composition with no Babel, prop-types or MUI utility dependency. Stable identity, frozen/symbol themes, actual null hook typing and unchanged current/app System/Box callers verified in SSR and Chrome. [Measurements](packages/vmui-private-theming/bench/results/README.md). Styling and full MUI remain separate; release/adoption pending. |
| [vmui-styled-engine](packages/vmui-styled-engine) | @mui/styled-engine 9.5.0 | Independent adapter over VPM Emotion: styled/theme/global APIs and MUI style hooks, without Babel runtime or prop-types. Unchanged current/app System callers, LTR/RTL cache ownership, CSS layers, focus, global cleanup and packed consumers verified. [Measurements](packages/vmui-styled-engine/bench/results/README.md). Provider-managed cache modes are excluded; release/adoption pending. |
| [vscheduler](packages/vscheduler) | scheduler 0.28.0 | Independent zero-dependency priority/deadline scheduler for React DOM 19.3.1. Indexed cancellation releases queued callbacks and obsolete delayed timers; self-cancellation suppresses continuations, and long waits avoid host timer overflow. Deterministic traces, actual React transitions/Suspense/hydration, Node/Bun, strict types and packed installs checked. [Measurements](packages/vscheduler/bench/results/README.md). Built; release/adoption pending. |
| [vpostcss-value-parser](packages/vpostcss-value-parser) | postcss-value-parser 4.2.0 | Independent dependency-free lexer, mutable value AST, traversal, serialization and dimensions. Explicit stacks handle 20,000 nested functions; malformed comments retain bytes and offsets stay bounded. 171 unchanged upstream assertions and 3,000 deterministic recovery/round-trip inputs. [Measurements](packages/vpostcss-value-parser/bench/results/README.md). |
| [vcss-to-react-native](packages/vcss-to-react-native) | css-to-react-native 3.2.0 | Independently written converter and shorthand grammars over three completed VPM helpers. Adds standard color aliases/comment handling, validates full shorthand inputs and uses safe own data properties. 269 unchanged tests, 1,774 differential results and actual styled-components native converter calls pass. Browser iframe StyleSheetManager is the app's direct caller; no native-app adoption is implied. [Published complete closure](https://github.com/VentiMath/vpm/releases/tag/css-to-react-native-3.2.0-r2), verified by public source hashes and fresh/frozen npm/Bun installs. [Measurements](packages/vcss-to-react-native/bench/results/README.md); noisy controls limit performance claims. App main `211e2186` removes the unused converter and styled-components chain; no package defect caused removal. |
| [vcss-color-keywords](packages/vcss-color-keywords) | css-color-keywords 1.0.0 | Independent CSS-standard color data with 148 named values and zero dependencies. Preserves all 146 upstream entries and adds missing cyan/magenta aliases, fixing valid border/shadow declarations in unchanged css-to-react-native 3.2.0. Node/Bun, 438 caller comparisons, strict types and exact packed installs checked. [Measurements](packages/vcss-color-keywords/bench/results/README.md). |
| [vclassnames](packages/vclassnames) | classnames 2.5.1 | Independent zero-dependency conditional classes, CSS-module binding and dedupe. Null-prototype dictionaries, own-property bindings and bounded deep arrays stay intact. Specialized collectors, a cached own-property intrinsic and less dedupe allocation reduce overhead. 4,332 black-box combinations, edge cases, unchanged Redoc SSR, Node/Bun types and exact installs pass. [Current measurements](packages/vclassnames/bench/optimized/README.md): Node Redoc-shaped calls take 14% less time; other Node directions are unestablished, with binding/dedupe medians still slightly higher. All four Bun cases take less time. Built, not published/adopted. The recorded Redoc viewer was removed in app main `211e2186`; caller checks are historical. |
| [vidb](packages/vidb) | idb 8.0.4; app 7.1.1 | Independent zero-dependency IndexedDB promises, transaction completion, shortcuts, cursors and typed schemas. Preserves the actual abort cause and permits handled request errors to commit; settled requests do not hang. Native Chrome, unchanged Firebase heartbeat/installation persistence with synthetic data, Node/Bun controls, strict types and exact archives checked. [Measurements](packages/vidb/bench/results/README.md) use fake-indexeddb; no browser disk-latency claim. Built, not adopted. |
| [vcamelize](packages/vcamelize) | camelize 1.0.1 | Independently written string and recursive key conversion with zero dependencies. Preserves literal string values, sparse arrays and Date/RegExp identity; detects cycles explicitly and defines data properties safely. 8,014 differential inputs and unchanged css-to-react-native 3.2.0 caller checks pass on Node/Bun, as do packed exports and strict types. Current styled-components still uses this converter. [Measurements](packages/vcamelize/bench/results/README.md): CSS-name fixtures take less time on both runtimes; the small Node recursive-object difference is unresolved at the recorded control precision. [Published camelize-1.0.1](https://github.com/VentiMath/vpm/releases/tag/camelize-1.0.1); public URLs, original-name overrides, source hashes and fresh/frozen installs verified. App main `211e2186` removes its former styled-components/converter chain and override. |
| [vbuffer-builder](packages/vbuffer-builder) | buffer-builder 0.2.0 | Growable binary buffer with checked writes and detached snapshots. Sass Embedded 2.3.0 no longer needs this helper. [Measurements](packages/vbuffer-builder/bench/results/README.md) |
| [vieee754](packages/vieee754) | ieee754 1.2.1 | Binary floating-point reads and writes for browser Buffer, including upstream midpoint rounding and NaN encoding. [Measurements](packages/vieee754/bench/results/README.md) |
| [vbase64-js](packages/vbase64-js) | base64-js 1.5.1 | Binary encoding for browser Buffer and Capacitor property lists. [Measurements](packages/vbase64-js/bench/results/README.md) |
| [vvarint](packages/vvarint) | varint 6.0.0 | Unsigned compilation IDs for Sass. Range and buffer capacity checks preserve exact integers and prevent partial writes to short buffers. [Measurements](packages/vvarint/bench/results/README.md) |
| [vsemver](packages/vsemver) | semver 7.8.6; app 7.5.4; Babel 6.3.2 | Independent app-used version parsing, comparisons, coercion and ranges, with isolated bounded caching. Unchanged Babel callers and app Capacitor/runtime checks pass. [Scope](packages/vsemver/README.md) and [measurements](packages/vsemver/bench/README.md). |
| [vlru-cache](packages/vlru-cache) | lru-cache 11.5.3; Babel caller 5.1.1 | Independent bounded synchronous count/size LRU, lazy TTL and disposal; no runtime dependencies. Babel, CSS, DOM-selector and path-scurry callers pass unchanged. [Scope](packages/vlru-cache/README.md) and [measurements](packages/vlru-cache/bench/README.md). |
| [vbalanced-match](packages/vbalanced-match) | balanced-match 5.0.0; caller controls 1.0.2 and 4.0.4 | Independent iterative delimiter matching without runtime dependencies. Preserves nesting, overlapping tokens and incomplete groups for unchanged brace-expansion/minimatch callers; explicit empty-delimiter behavior and cross-realm RegExp support. [Scope](packages/vbalanced-match/README.md) and [measurements](packages/vbalanced-match/bench/results/README.md). |
| [vbrace-expansion](packages/vbrace-expansion) | brace-expansion 5.0.13; app controls 5.0.4 and 2.0.2 | Independent expansion using vbalanced-match, explicit interpreter frames and bounded products. No random escape sentinels or JavaScript recursion; unchanged minimatch 5/9/10 and glob 13 source callers verified. [Scope and limits](packages/vbrace-expansion/README.md), [measurements](packages/vbrace-expansion/bench/results/README.md). |
| [vminimatch](packages/vminimatch) | minimatch 11.0.9; caller controls 5.1.9, 9.0.9 and 10.2.4 | Independent bounded glob interpreter using the VPM brace closure. Compact numeric ranges, explicit extglob/path stacks and adapters for unchanged glob 13 raw/Redocly callers. [Scope and limits](packages/vminimatch/README.md), [measurements](packages/vminimatch/bench/README.md). |
| [vpicomatch](packages/vpicomatch) | picomatch 4.0.7 and 4.0.3 | Build filters with bounded VPM segment matching and independent glob-prefix scanning. The [jscodeshift ignore check](scripts/pirates-conformance#worker-ignore-rules) covers the application rules without micromatch, braces or fill-range. | [Caller checks](scripts/vite-files-conformance#path-filters), [measurements](packages/vpicomatch/bench/results) |
| [vfdir](packages/vfdir) | fdir 6.5.0 | Shared sync and async directory traversal with bounded I/O, branch-local symlink checks and VPM path filters. | [Caller checks](scripts/vite-files-conformance#directory-discovery), [measurements](packages/vfdir/bench/results) |
| [vtinyglobby](packages/vtinyglobby) | tinyglobby 0.2.17 and 0.2.15 | Combines VPM path matching and directory walks. Finds literal parentheses in route paths that 0.2.15 misses. | [Caller checks](scripts/vite-files-conformance#vite-glob-discovery), [measurements](packages/vtinyglobby/bench/results) |
| [vreact-refresh](packages/vreact-refresh) | react-refresh 0.19.0 and 0.17.0 | Adds development component registration and hook signatures using the caller’s Babel types and Vite’s existing runtime. | [Caller checks](scripts/react-refresh-conformance), [measurements](packages/vreact-refresh/bench/results) |
| [vpostcss](packages/vpostcss) | postcss 8.5.35 and 8.5.8 | Keeps original CSS spelling and imported locations through Vite asset rewriting. Uses vsource-map-js for optional mappings. | [Caller checks](scripts/postcss-conformance), [measurements](packages/vpostcss/bench/results) |
| [vprismjs](packages/vprismjs) | prismjs 1.30.0 | Renders manual code blocks as DOM nodes with Bash and TSX built in. Preserved source for 88 static examples. | [Caller checks](scripts/reader-conformance), [measurements](packages/vprismjs/bench/results) |
| [vbabel-runtime](packages/vbabel-runtime) | @babel/runtime 8.1.8 and 7.28.6 | Prop merging and exclusion for the date pickers. Supports the legacy ESM import paths alongside current helpers. | [Caller checks](scripts/babel-runtime-conformance), [measurements](packages/vbabel-runtime/bench/results) |
| [vprop-types](packages/vprop-types) | prop-types 15.8.1 | Development checks for fields and charts. Recognizes React 19 elements and bigint children without pulling in React. | [Caller checks](scripts/prop-types-conformance), [measurements](packages/vprop-types/bench/results) |
| [vgooglemaps-js-api-loader](packages/vgooglemaps-js-api-loader) | @googlemaps/js-api-loader 2.1.3 and 1.16.8 | Share in-flight script requests, reject conflicting configuration without exposing keys, and allow a fresh attempt after a failed load. | [Checks](scripts/google-maps-conformance) · [Measurements](packages/vgooglemaps-js-api-loader/bench/results) |
| [vreact-google-maps-api](packages/vreact-google-maps-api) | @react-google-maps/api 2.20.8 and 2.20.6 | One loader dependency for the map and marker. Keep the marker attached through parent updates and detach it on unmount. | [Checks](scripts/google-maps-conformance) · [Measurements](packages/vreact-google-maps-api/bench/results) |
| [vreact-apexcharts](packages/vreact-apexcharts) | react-apexcharts 2.2.1 and 1.7.0 | Keeps changes in order during asynchronous chart updates. Supports the installed 4.5.0 engine and the current comparison engine. | [Caller checks](scripts/react-apexcharts-conformance), [measurements](packages/vreact-apexcharts/bench/results) |
| [vtapable](packages/vtapable) | tapable 2.3.6 and 2.3.0 | Runs resolver hooks without runtime code generation. Registration during dispatch applies on the next call. | [Caller checks](scripts/tailwind-resolve-conformance), [measurements](packages/vtapable/bench/results) |
| [venhanced-resolve](packages/venhanced-resolve) | enhanced-resolve 5.27.3 and 5.20.0 | Resolves Tailwind styles and plugins using a bounded file cache, conditional exports and direct filesystem probes. | [Caller checks](scripts/tailwind-resolve-conformance), [measurements](packages/venhanced-resolve/bench/results) |
| [vsupports-color](packages/vsupports-color) | supports-color 8.1.1 | Sass diagnostics use vhas-flag. Explicit probes forget a removed FORCE_COLOR override. | [Caller checks](scripts/sass-helpers-conformance), [measurements](packages/vsupports-color/bench/results) |
| [vsync-message-port](packages/vsync-message-port) | sync-message-port 1.2.0 | Worker messages for synchronous Sass compilation. Preserves queued data before close and wakes a waiting reader. | [Caller checks](scripts/sass-helpers-conformance), [measurements](packages/vsync-message-port/bench/results) |
| [vsync-child-process](packages/vsync-child-process) | sync-child-process 1.1.1 | Keeps input buffers intact and drains both output pipes before reporting the child exit. | [Caller checks](scripts/sass-helpers-conformance), [measurements](packages/vsync-child-process/bench/results) |
| [vfast-string-truncated-width](packages/vfast-string-truncated-width) | fast-string-truncated-width 3.0.3 | Reports the measured prefix width and a finite UTF-16 slice point at a terminal column limit. | [Caller checks](scripts/cli-width-conformance), [measurements](packages/vfast-string-truncated-width/bench/results) |
| [vfast-string-width](packages/vfast-string-width) | fast-string-width 3.0.2 | Measures full labels with the same width rules used for truncated prefixes. | [Caller checks](scripts/cli-width-conformance), [measurements](packages/vfast-string-width/bench/results) |
| [vfast-wrap-ansi](packages/vfast-wrap-ansi) | fast-wrap-ansi 0.2.2 | Keeps combined glyphs, terminal styles and hyperlinks intact at inserted breaks. | [Caller checks](scripts/cli-width-conformance), [measurements](packages/vfast-wrap-ansi/bench/results) |
| [vclack-core](packages/vclack-core) | @clack/core 1.4.2 | Restores input state on cancellation, errors and EOF. Edits whole graphemes. | [Caller checks](scripts/cli-width-conformance), [measurements](packages/vclack-core/bench/results) |
| [vclack-prompts](packages/vclack-prompts) | @clack/prompts 1.6.0 | Renders the setup menus, path validation and logs with VPM terminal packages. | [Caller checks](scripts/cli-width-conformance), [measurements](packages/vclack-prompts/bench/results) |
| [vastryxdesign-cli](packages/vastryxdesign-cli) | @astryxdesign/cli 0.7.36 | Previews four application migrations and blocks conflicting edits. Writes 809 page and block templates and checks Neutral theme builds without evaluating the theme source. | [Checks](scripts/astryx-cli-conformance), [measurements](packages/vastryxdesign-cli/bench/results) |
| [vcommander](packages/vcommander) | commander 12.1.0 | Dispatches nested commands with inherited flags, typed option errors and ordered action hooks. | [Caller checks](scripts/astryx-conformance), [measurements](packages/vcommander/bench/results) |
| [vjiti](packages/vjiti) | jiti 2.7.0 | Loads trusted project modules using the host runtime and supports uncached theme edits. | [Caller checks](scripts/astryx-conformance), [measurements](packages/vjiti/bench/results) |
| [vslice-ansi](packages/vslice-ansi) | slice-ansi 10.0.1 | Keeps whole graphemes, colors and hyperlinks when clipping terminal columns. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vslice-ansi/bench/results) |
| [vwrap-ansi](packages/vwrap-ansi) | wrap-ansi 11.0.0 | Shares prompt layout and preserves terminal styles across wrapped help lines. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vwrap-ansi/bench/results) |
| [vcli-width](packages/vcli-width) | cli-width 4.1.0 | Reads current dimensions without filling defaults into caller options. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vcli-width/bench/results) |
| [vmute-stream](packages/vmute-stream) | mute-stream 4.0.0 | Forwards prompt redraws and discards muted writes without retaining them. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vmute-stream/bench/results) |
| [vinquirer-ansi](packages/vinquirer-ansi) | @inquirer/ansi 1.0.2 | Reuses short clear sequences and checks numeric positions before emitting control bytes. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vinquirer-ansi/bench/results) |
| [vinquirer-figures](packages/vinquirer-figures) | @inquirer/figures 1.0.15 | Provides immutable prompt symbols and switches to legacy terminal fallbacks. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vinquirer-figures/bench/results) |
| [vyoctocolors-cjs](packages/vyoctocolors-cjs) | yoctocolors-cjs 2.1.3 | Formats nested prompt colors and restores the outer intensity after shared bold and dim resets. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vyoctocolors-cjs/bench/results) |
| [vinquirer-type](packages/vinquirer-type) | @inquirer/type 3.0.10 | Checks nested theme callbacks, prompt replies, stream context and cancellation at compile time. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vinquirer-type/bench/results) |
| [vinquirer-core](packages/vinquirer-core) | @inquirer/core 10.3.2 | Fixes an upstream confirmation error on dumb terminals. Typing Y, Backspace, N, Enter now declines instead of accepting. [Reproduction](scripts/terminal-layout-conformance#backspace-on-dumb-terminals). | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vinquirer-core/bench/results) |
| [vinquirer-confirm](packages/vinquirer-confirm) | @inquirer/confirm 5.1.21 | Confirms the worker directory with edited yes/no answers, default replies, Tab and a custom prefix. | [Caller checks](scripts/terminal-layout-conformance), [measurements](packages/vinquirer-confirm/bench/results) |
| [vyargs-parser](packages/vyargs-parser) | yargs-parser 21.1.1 | Repeated `--cwd` used to throw upstream. Keeps the last normalized path and preserves MSW command discovery and typed arguments. | [Caller checks](scripts/terminal-layout-conformance#msw-commands), [measurements](packages/vyargs-parser/bench/results) |
| [vmarked](packages/vmarked) | marked 4.3.0 | Renders trusted documentation with forward references, queued inline tokens, custom heading anchors and synchronous highlighting. Bounds nesting and rejects unsupported modes. | [Caller checks](scripts/markdown-conformance), [measurements](packages/vmarked/bench/results) |
| [vmswjs-interceptors](packages/vmswjs-interceptors) | @mswjs/interceptors 0.37.6 | Matches the encoded URL before parameter decoding. Keeps the original body available for passthrough after a resolver reads it, with reversible Fetch setup and cancellation. | [Caller checks](scripts/msw-conformance#request-matching), [measurements](packages/vmswjs-interceptors/bench/results) |
| [vxmldom](packages/vxmldom) | @xmldom/xmldom 0.9.12 and 0.8.11 | Builds an XML tree with vsaxes for both plist reader versions. Rejects trailing text and invalid character references that the installed 0.8.11 reader silently accepts. | [Caller checks](scripts/plist-conformance#xml-reader), [measurements](packages/vxmldom/bench/results) |
| [vxml2js](packages/vxml2js) | xml2js 0.6.2 | Checks the entire document before delivering a result. The 0.6.2 callback can return success before trailing text or a second root is checked. Own-property grouping also preserves element names such as constructor. | [Caller checks](scripts/sax-conformance#capacitor-xml), [measurements](packages/vxml2js/bench/results) |
| [velementtree](packages/velementtree) | elementtree 0.1.7 | Reads Android package metadata through vsax. Traverses child paths without recursion and reports duplicate attributes that 0.1.7 silently discards. Missing attributes cannot resolve to inherited methods. | [Caller checks](scripts/sax-conformance#android-sdk-metadata), [measurements](packages/velementtree/bench/results) |
| [vini](packages/vini) | ini 7.0.0 and 4.1.3 | Preserves the full Windows network path and backslashes before comment markers across a write and read. Both controls lose path characters in these cases. | [Caller checks](scripts/native-run-conformance#emulator-settings), [measurements](packages/vini/bench/results) |
| [vsplit2](packages/vsplit2) | split2 4.2.0 | Splits UTF-8 across arbitrary chunk boundaries. The optional length limit applies to complete lines in a single chunk as well as buffered lines. | [Caller checks](scripts/native-run-conformance#emulator-and-adb-output), [measurements](packages/vsplit2/bench/results) |
| [vthrough2](packages/vthrough2) | through2 5.0.15 and 4.0.2 | Uses the built-in Transform in place of readable-stream. Keeps the callable CommonJS API for native-run alongside modern named imports. | [Caller checks](scripts/native-run-conformance#android-stream-transforms), [measurements](packages/vthrough2/bench/results) |
| [vbplist-parser](packages/vbplist-parser) | bplist-parser 0.9.0 and 0.3.2 | Preserves large integers that 0.3.2 truncates. The result array logs them as decimal strings so native-run can serialize messages that throw with 0.9.0. Uses native BigInt without big-integer. | [Caller checks](scripts/native-run-conformance#ios-binary-property-lists), [measurements](packages/vbplist-parser/bench/results) |
| [vbuffer-crc32](packages/vbuffer-crc32) | buffer-crc32 1.0.0 and 0.2.13 | Uses the runtime CRC32 operation. Accepts typed arrays and DataView slices, and uses at most 64 KiB of scratch space for zero runs. | [Caller checks](scripts/native-run-conformance#zip-filename-checksums), [measurements](packages/vbuffer-crc32/bench/results) |
| [vpend](packages/vpend) | pend 1.2.0 | Drains long synchronous backlogs without recursive dispatch. A throwing task releases its slot before the error propagates. | [Caller checks](scripts/native-run-conformance#archive-file-queue), [measurements](packages/vpend/bench/results) |
| [vfd-slicer](packages/vfd-slicer) | fd-slicer 1.1.0 | Reports actual bytes copied at EOF. Defers descriptor closure through pending reads and uses native stream cancellation. | [Caller checks](scripts/native-run-conformance#range-reads), [measurements](packages/vfd-slicer/bench/results) |
| [vyauzl](packages/vyauzl) | yauzl 3.4.0 and 2.10.0 | Checks full payload CRC32 and decoded sizes while streaming. Bounded central directory reads preserve lazy delivery for APK and IPA callers. | [Caller checks](scripts/native-run-conformance#zip-entry-streams), [measurements](packages/vyauzl/bench/results) |
| [vionic-utils-fs](packages/vionic-utils-fs) | @ionic/utils-fs 3.1.7 | Bounds concurrent filesystem work and keeps SDK pruning paths correct with trailing separators. | [Caller checks](scripts/native-run-conformance#mobile-filesystems), [measurements](packages/vionic-utils-fs/bench/results) |
| [vionic-utils-terminal](packages/vionic-utils-terminal) | @ionic/utils-terminal 2.3.5 | Aligns device lists with VPM display widths and preserves separate paths that share a home directory prefix. | [Caller checks](scripts/native-run-conformance#mobile-terminal-output), [measurements](packages/vionic-utils-terminal/bench/results) |
| [vionic-utils-array](packages/vionic-utils-array) | @ionic/utils-array 2.1.6 | Keeps parallel executable checks in PATH order and skips holes without losing explicit undefined values. | [Caller checks](scripts/native-run-conformance#executable-lookup-order), [measurements](packages/vionic-utils-array/bench/results) |
| [vionic-utils-stream](packages/vionic-utils-stream) | @ionic/utils-stream 3.1.7 | Captures split stdout and stderr as bytes. Partial reads leave the unread suffix in place and check bounds before advancing. | [Caller checks](scripts/native-run-conformance#process-output-capture), [measurements](packages/vionic-utils-stream/bench/results) |
| [vionic-utils-object](packages/vionic-utils-object) | @ionic/utils-object 2.1.6 | Keeps one lowercase key per Windows variable. Prototype names such as `__proto__` survive as ordinary data. | [Caller checks](scripts/native-run-conformance#environment-keys), [measurements](packages/vionic-utils-object/bench/results) |
| [vionic-utils-process](packages/vionic-utils-process) | @ionic/utils-process 2.1.12 | Merges child environments and splits PATH and PATHEXT, preserving empty entries. Uses one VPM dependency and loads no process tree or signal handlers. | [Caller checks](scripts/native-run-conformance#process-environments), [measurements](packages/vionic-utils-process/bench/results) |
| [vionic-utils-subprocess](packages/vionic-utils-subprocess) | @ionic/utils-subprocess 3.0.1 | Honors caller-supplied PATHEXT, leaves spawn options unchanged and decodes interleaved stdout and stderr independently. | [Caller checks](scripts/native-run-conformance#mobile-commands), [measurements](packages/vionic-utils-subprocess/bench/results) |
| [vionic-cli-framework-output](packages/vionic-cli-framework-output) | @ionic/cli-framework-output 2.2.8 | Routes build progress and logs to the selected stream, with display-width-aware wrapping and cleanup on success or failure. | [Caller checks](scripts/native-run-conformance#mobile-cli-output), [measurements](packages/vionic-cli-framework-output/bench/results) |
| [vprompts](packages/vprompts) | prompts 2.4.2 | Preserves device object identity, edits text by grapheme and restores terminal state on cancellation, EOF and input errors. | [Caller checks](scripts/native-run-conformance#capacitor-prompts), [measurements](packages/vprompts/bench/results) |
| [vopen](packages/vopen) | open 8.4.2 | Launches Capacitor projects with separate arguments. Missing programs reject even in detached mode, so the caller can report a launch failure. | [Caller checks](scripts/native-run-conformance#desktop-launchers), [measurements](packages/vopen/bench/results) |
| [vtar](packages/vtar) | tar 7.5.23 | Checks the entire archive and destination paths before writing, bounds decompression and preserves the executable Gradle wrapper. | [Caller checks](scripts/native-run-conformance#capacitor-templates), [measurements](packages/vtar/bench/results) |
| [vnative-run](packages/vnative-run) | native-run 2.0.3 | Checks the selected target and forwarding ports before installation and bounds emulator startup waits. | [Caller checks](scripts/native-run-conformance#native-device-commands), [measurements](packages/vnative-run/bench/results) |
| [vcapacitor-cli](packages/vcapacitor-cli) | @capacitor/cli 8.2.0 | Stages the web build and preserves local Swift dependencies and plugin registrations while syncing the App plugin. | [Caller checks](scripts/native-run-conformance#mobile-sync), [measurements](packages/vcapacitor-cli/bench/results) |
| [vbabel-helper-plugin-utils](packages/vbabel-helper-plugin-utils) | @babel/helper-plugin-utils 7.29.17 | When Babel supplies a partial plugin API, the helper preserves inherited version checks and hidden properties. All three reference versions lose those in the regression test. | [Caller checks](scripts/babel-plugin-utils-conformance), [measurements](packages/vbabel-helper-plugin-utils/bench/results) |
| [vbabel-plugin-syntax-jsx](packages/vbabel-plugin-syntax-jsx) | @babel/plugin-syntax-jsx 7.29.7 | Repeated setup reuses an existing JSX flag or tuple. Babel 7.29.7 adds duplicate entries. A TypeScript parser keeps control of JSX. | [Caller checks](scripts/babel-syntax-conformance#jsx), [measurements](packages/vbabel-plugin-syntax-jsx/bench/results) |
| [vbabel-plugin-syntax-typescript](packages/vbabel-plugin-syntax-typescript) | @babel/plugin-syntax-typescript 7.29.7 | Consolidates TypeScript options so an existing parser entry cannot mask explicit declaration mode or reserved JSX syntax checks. | [Caller checks](scripts/babel-syntax-conformance#typescript), [measurements](packages/vbabel-plugin-syntax-typescript/bench/results) |
| [vbabel-helper-skip-transparent-expression-wrappers](packages/vbabel-helper-skip-transparent-expression-wrappers) | @babel/helper-skip-transparent-expression-wrappers 7.29.7 | Preserves leaf nodes and paths across six wrapper forms without runtime dependencies. Detects cycles without limiting valid nesting. | [Caller checks](scripts/babel-expression-conformance#wrappers), [measurements](packages/vbabel-helper-skip-transparent-expression-wrappers/bench/results) |
| [vbabel-helper-annotate-as-pure](packages/vbabel-helper-annotate-as-pure) | @babel/helper-annotate-as-pure 7.29.7 | Adds one pure marker while preserving existing comments. Skips removed traversal paths and needs no runtime dependencies. | [Caller checks](scripts/babel-expression-conformance#pure), [measurements](packages/vbabel-helper-annotate-as-pure/bench/results) |
| [vbabel-plugin-transform-optional-chaining](packages/vbabel-plugin-transform-optional-chaining) | @babel/plugin-transform-optional-chaining 7.29.7 | Preserves method receivers, even for grouped tags and shadowed call or bind. Keeps argument effects before a grouped call throws. | [Caller checks](scripts/babel-short-circuit-conformance#optional), [measurements](packages/vbabel-plugin-transform-optional-chaining/bench/results) |
| [vbabel-plugin-transform-nullish-coalescing-operator](packages/vbabel-plugin-transform-nullish-coalescing-operator) | @babel/plugin-transform-nullish-coalescing-operator 7.29.7 | Evaluates globals and computed properties once and preserves falsy values. Keeps defaults lazy, including with optional chains. | [Caller checks](scripts/babel-short-circuit-conformance#nullish), [measurements](packages/vbabel-plugin-transform-nullish-coalescing-operator/bench/results) |
| [vbabel-helper-module-imports](packages/vbabel-helper-module-imports) | @babel/helper-module-imports 7.29.7 | Keeps runtime bindings apart from attributed imports and quotes names that are not identifiers. | [Caller checks](scripts/babel-modules-conformance#imports), [measurements](packages/vbabel-helper-module-imports/bench/results) |
| [vbabel-helper-module-transforms](packages/vbabel-helper-module-transforms) | @babel/helper-module-transforms 7.29.7 | Uses live getters for export bindings, including aliases, re-exports and updates. Avoids copying imported values into snapshots. | [Caller checks](scripts/babel-modules-conformance#transforms), [measurements](packages/vbabel-helper-module-transforms/bench/results) |
| [vbabel-plugin-transform-modules-commonjs](packages/vbabel-plugin-transform-modules-commonjs) | @babel/plugin-transform-modules-commonjs 7.29.7 | Keeps explicit initialization imports eager under lazy loading, even when a named import shares the same module. Uses VPM module helpers for live bindings. | [Caller checks](scripts/babel-modules-conformance#commonjs-plugin), [measurements](packages/vbabel-plugin-transform-modules-commonjs/bench/results) |
| [vbabel-helper-optimise-call-expression](packages/vbabel-helper-optimise-call-expression) | @babel/helper-optimise-call-expression 7.29.7 | Builds calls and optional calls without loading @babel/types. Preserves the receiver and forwards the arguments object through apply. | [Caller checks](scripts/babel-calls-conformance), [measurements](packages/vbabel-helper-optimise-call-expression/bench/results) |
| [vbabel-helper-member-expression-to-functions](packages/vbabel-helper-member-expression-to-functions) | @babel/helper-member-expression-to-functions 7.29.7 | Handles optional method chains leading to private fields that Babel 7.29.7 rejects. Evaluates a loose private tag receiver once. | [Caller checks](scripts/babel-members-conformance#members), [measurements](packages/vbabel-helper-member-expression-to-functions/bench/results) |
| [vbabel-helper-replace-supers](packages/vbabel-helper-replace-supers) | @babel/helper-replace-supers 7.29.7 | Preserves the derived receiver for super template tags. Handles implicit base classes in loose mode without requesting a missing superclass. | [Caller checks](scripts/babel-members-conformance#supers), [measurements](packages/vbabel-helper-replace-supers/bench/results) |
| [vbabel-helper-create-class-features-plugin](packages/vbabel-helper-create-class-features-plugin) | @babel/helper-create-class-features-plugin 7.29.7 | Converts computed field keys once per class. Preserves `new.target` and outer bindings across `super()` branches. Loose `__proto__` fields become own properties. | [Caller checks](scripts/babel-members-conformance#features), [measurements](packages/vbabel-helper-create-class-features-plugin/bench/results) |
| [vbabel-plugin-transform-class-properties](packages/vbabel-plugin-transform-class-properties) | @babel/plugin-transform-class-properties 7.29.7 | Uses the VPM class feature helper for public and private fields. Leaves existing parser plugins and option tuples intact. | [Caller checks](scripts/babel-members-conformance#properties), [measurements](packages/vbabel-plugin-transform-class-properties/bench/results) |
| [vbabel-plugin-transform-private-methods](packages/vbabel-plugin-transform-private-methods) | @babel/plugin-transform-private-methods 7.29.7 | Keeps private method names, strict receivers and non-constructibility after extraction. Preserves right-hand side effects on failed loose method writes. | [Caller checks](scripts/babel-members-conformance#methods), [measurements](packages/vbabel-plugin-transform-private-methods/bench/results) |
| [vbabel-plugin-transform-typescript](packages/vbabel-plugin-transform-typescript) | @babel/plugin-transform-typescript 7.29.7 | Erases type-only declarations and imports, preserves JSX and runtime module edges and lowers parameter properties through the VPM class helper. | [Caller checks](scripts/babel-members-conformance#typescript), [measurements](packages/vbabel-plugin-transform-typescript/bench/results) |
| [vbabel-preset-typescript](packages/vbabel-preset-typescript) | @babel/preset-typescript 7.29.7 | Selects TS, TSX, MTS and CTS behavior using VPM transforms. Preserves module scope in type-only files. | [Caller checks](scripts/babel-plugin-utils-conformance#preset), [measurements](packages/vbabel-preset-typescript/bench/results) |
| [vpirates](packages/vpirates) | pirates 4.0.7 | Restores handlers on out-of-order removal, validates extensions before installing hooks and passes typed TSX to Babel on Bun. | [Caller checks](scripts/pirates-conformance), [measurements](packages/vpirates/bench/results) |
| [vkind-of](packages/vkind-of) | kind-of 6.0.3 | Keeps records with iterator or callee methods eligible for deep copying. Avoids reading user constructors and tag getters during classification. | [Caller checks](scripts/pirates-conformance#kind-of), [measurements](packages/vkind-of/bench/results) |
| [vis-plain-object](packages/vis-plain-object) | is-plain-object 2.0.4 | Preserves cross-realm and inherited records. Rejects class constructors disguised by isPrototypeOf and skips constructor getters. | [Caller checks](scripts/pirates-conformance#is-plain-object), [measurements](packages/vis-plain-object/bench/results) |
| [vshallow-clone](packages/vshallow-clone) | shallow-clone 3.0.1 | Copies `__proto__` as data. Preserves pattern state, holes and view offsets without reading source constructors. | [Caller checks](scripts/pirates-conformance#shallow-clone), [measurements](packages/vshallow-clone/bench/results) |
| [vclone-deep](packages/vclone-deep) | clone-deep 4.0.1 | Copies nested options with VPM helpers, preserves callbacks and holes, and handles cycles without constructing plugin classes. | [Caller checks](scripts/pirates-conformance#clone-deep), [measurements](packages/vclone-deep/bench/results) |
| [vpkg-dir](packages/vpkg-dir) | pkg-dir 3.0.0 | Finds package roots without runtime dependencies. Ignores directories named package.json and sees manifest changes on the next call. | [Caller checks](scripts/pirates-conformance#pkg-dir), [measurements](packages/vpkg-dir/bench/results) |
| [vfind-cache-dir](packages/vfind-cache-dir) | find-cache-dir 2.1.0 | Locates scoped caches with vpkg-dir. Supports a single file, checks relative paths and uses native recursive directory creation. | [Caller checks](scripts/pirates-conformance#find-cache-dir), [measurements](packages/vfind-cache-dir/bench/results) |
| [vsource-map](packages/vsource-map) | source-map 0.6.1 | Shares the VPM mapping engine across CSS and JavaScript. Keeps unmapped gaps anonymous and snapshots source metadata. | [Caller checks](scripts/pirates-conformance#source-map), [measurements](packages/vsource-map/bench/results) |
| [vsource-map-support](packages/vsource-map-support) | source-map-support 0.5.21 | Maps Babel Register errors to original locations with bounded retention and a removable hook. Leaves malformed maps and unmapped frames readable. | [Caller checks](scripts/pirates-conformance#source-map-support), [measurements](packages/vsource-map-support/bench/results) |
| [vjson5](packages/vjson5) | json5 2.2.3 | Reads Babel configuration without evaluation. Iterative parsing and revival handle deeply nested input and preserve own prototype-named fields. | [Caller checks](scripts/pirates-conformance#json5), [measurements](packages/vjson5/bench/results) |
| [vbabel-register](packages/vbabel-register) | @babel/register 7.29.7 | Uses VPM hooks, cache directories, option copies and stack mapping. Checks source contents on cache hits and avoids the legacy mkdir dependency. | [Caller checks](scripts/pirates-conformance#babel-register), [measurements](packages/vbabel-register/bench/results) |
| [vgraceful-fs](packages/vgraceful-fs) | graceful-fs 4.2.11 | Retries descriptor pressure without replacing native close functions. Closing other files never resets the retry window. | [Caller checks](scripts/pirates-conformance#graceful-fs), [measurements](packages/vgraceful-fs/bench/results) |
| [vneo-async](packages/vneo-async) | neo-async 2.6.2 | Runs the file loop with one completion per batch, duplicate callback checks and direct iteration over arrays. | [Caller checks](scripts/pirates-conformance#neo-async), [measurements](packages/vneo-async/bench/results) |
| [vtmp](packages/vtmp) | tmp 0.2.7 | Reserves files in one exclusive open. Checks file identity before removing a path or closing a reused descriptor. | [Caller checks](scripts/pirates-conformance#tmp), [measurements](packages/vtmp/bench/results) |
| [vwrite-file-atomic](packages/vwrite-file-atomic) | write-file-atomic 5.0.1 | Uses exclusive sibling files and native UUIDs instead of imurmurhash. Serializes writes per destination, snapshots submitted byte views and rejects staging files replaced by a callback. | [Caller checks](scripts/pirates-conformance#write-file-atomic), [measurements](packages/vwrite-file-atomic/bench/results) |
| [vbabel-plugin-syntax-flow](packages/vbabel-plugin-syntax-flow) | @babel/plugin-syntax-flow 7.29.7 | Merges existing Flow settings into one effective parser entry. Explicit false takes effect without changing shared options. Defers to TypeScript. | [Caller checks](scripts/pirates-conformance#babel-plugin-syntax-flow), [measurements](packages/vbabel-plugin-syntax-flow/bench/results) |
| [vbabel-plugin-transform-flow-strip-types](packages/vbabel-plugin-transform-flow-strip-types) | @babel/plugin-transform-flow-strip-types 7.29.7 | Strips Flow annotations in JavaScript worker transforms. Preserves unrelated comments and rejects missing directives without leaking state between files. | [Caller checks](scripts/pirates-conformance#babel-plugin-transform-flow-strip-types), [measurements](packages/vbabel-plugin-transform-flow-strip-types/bench/results) |
| [vbabel-preset-flow](packages/vbabel-preset-flow) | @babel/preset-flow 7.29.7 | Configures both VPM Flow plugins for JavaScript codemods and preserves Babel filename filtering. | [Caller checks](scripts/pirates-conformance#babel-preset-flow), [measurements](packages/vbabel-preset-flow/bench/results) |
| [vast-types](packages/vast-types) | ast-types 0.16.1 | Recast and jscodeshift builders, visitors and path edits for TSX codemods without a tslib dependency. | [Caller checks](scripts/pirates-conformance#ast-types), [measurements](packages/vast-types/bench/results) |
| [vrecast](packages/vrecast) | recast 0.23.12 | Source-preserving JavaScript and TSX edits with the host parser and vast-types. No fallback tokenizer. | [Caller checks](scripts/pirates-conformance#recast), [measurements](packages/vrecast/bench/results) |
| [vjscodeshift](packages/vjscodeshift) | jscodeshift 17.3.0 | TSX and Babel collection queries and edits through vrecast and vast-types. No Esprima or worker dependencies on this path. | [Caller checks](scripts/pirates-conformance#jscodeshift), [measurements](packages/vjscodeshift/bench/results) |
| [vbabel-helper-globals](packages/vbabel-helper-globals) | @babel/helper-globals 7.28.0 | Generates compact name tables and checks local shadowing through Babel Traverse. | [Caller checks](scripts/babel-types-conformance#globals), [measurements](packages/vbabel-helper-globals/bench/results) |
| [vbabel-types](packages/vbabel-types) | @babel/types 7.29.0 | Shared grammar tables for syntax construction, traversal and checks. Exercises React Refresh with the in-house runtime. | [Caller checks](scripts/babel-types-conformance#types), [measurements](packages/vbabel-types/bench/results) |
| [vbabel-compat-data](packages/vbabel-compat-data) | @babel/compat-data 7.29.0 | Builds the two tables used by target selection. Shares repeated data while preserving independent rows. | [Caller checks](scripts/babel-types-conformance#compat), [measurements](packages/vbabel-compat-data/bench/results) |
| [vbabel-template](packages/vbabel-template) | @babel/template 7.28.6 | Compiles reusable placeholder edits for Babel helpers and TSX builds with VPM syntax trees and code frames. | [Caller checks](scripts/babel-types-conformance#template), [measurements](packages/vbabel-template/bench/results) |
| [vnode-releases](packages/vnode-releases) | node-releases 2.0.71 | Keeps alpha builds out of stable target selection even on earlier Browserslist versions. The projected tables total 9,506 bytes, down from 61,442. | [Caller checks](scripts/browserslist-conformance#node-releases), [measurements](packages/vnode-releases/bench/results) |
| [velectron-to-chromium](packages/velectron-to-chromium) | electron-to-chromium 1.5.515 | Derives 297 forward mappings from the build history, including historic prerelease-only lines. Skips full and reverse lookup tables at runtime. | [Caller checks](scripts/browserslist-conformance#electron-to-chromium), [measurements](packages/velectron-to-chromium/bench/results) |
| [vbaseline-browser-mapping](packages/vbaseline-browser-mapping) | baseline-browser-mapping 2.11.46 | Defers loading 677 changes until a Baseline query. Uses UTC dates to prevent version selection from shifting with the host time zone. | [Caller checks](scripts/browserslist-conformance#baseline-browser-mapping), [measurements](packages/vbaseline-browser-mapping/bench/results) |
| [vcaniuse-lite](packages/vcaniuse-lite) | caniuse-lite 1.0.30001835 | Reconstructs 728 version records from aligned browser usage and release data. Preserves preview slots and rejects malformed input to the optional unpackers. | [Caller checks](scripts/browserslist-conformance#caniuse-lite), [measurements](packages/vcaniuse-lite/bench/results) |
| [vbrowserslist](packages/vbrowserslist) | browserslist 4.30.0 | Uses four VPM datasets and a bounded query cache. Picks up changed project settings on the next call and keeps Safari previews after stable versions. | [Caller checks](scripts/browserslist-conformance#browserslist), [measurements](packages/vbrowserslist/bench/results) |
| [vbabel-helper-compilation-targets](packages/vbabel-helper-compilation-targets) | @babel/helper-compilation-targets 8.1.5 | Resolves production and development targets with vbrowserslist. Explains missing support for Safari previews without treating tp as a version number. | [Caller checks](scripts/browserslist-conformance#babel-compilation-targets), [measurements](packages/vbabel-helper-compilation-targets/bench/results) |
| [vbabel-parser](packages/vbabel-parser) | @babel/parser 8.1.9 | Traverses labeled token snippets, interface keys and nested generic arguments in Astryx codemods. Preserves source spans for CLI requests and document writes across 3,002 application files, including TypeScript declarations and optional fields. Reads TypeScript generic arrows even when JSX is enabled. | [Caller checks](scripts/babel-language-conformance#parser), [measurements](packages/vbabel-parser/bench/results) |
| [vbabel-generator](packages/vbabel-generator) | @babel/generator 8.1.9 | Generates code from edited syntax trees and records named mappings with VPM packages. Checks emitted programs by parsing them again. | [Caller checks](scripts/babel-language-conformance#generator), [measurements](packages/vbabel-generator/bench/results) |
| [vbabel-traverse](packages/vbabel-traverse) | @babel/traverse 8.1.8 | Shares path identity across visitor callbacks, scope analysis and edits. Checks hook signatures and component registration through Babel Core. | [Caller checks](scripts/babel-language-conformance#traverse), [measurements](packages/vbabel-traverse/bench/results) |
| [vbabel-helpers](packages/vbabel-helpers) | @babel/helpers 8.1.8 | Constructs fresh helper declarations with collision-safe dependency references. Tests compiled class and module behavior through Babel Core. | [Caller checks](scripts/babel-language-conformance#helpers), [measurements](packages/vbabel-helpers/bench/results) |
| [vbabel-core](packages/vbabel-core) | @babel/core 8.1.9 | Runs compiler passes with VPM packages. Preserves directive order and JSX backslashes. Verified transformed trees for 1,044 TSX modules. | [Caller checks](scripts/babel-language-conformance#core), [measurements](packages/vbabel-core/bench/results) |
| [vvitejs-plugin-react](packages/vvitejs-plugin-react) | @vitejs/plugin-react 6.4.0 | Uses Vite’s JSX transform for vemotion-react. Checks state preservation and remounting after hook changes in a real browser. | [Caller checks](scripts/vite-react-conformance#react), [measurements](packages/vvitejs-plugin-react/bench/results) |
| [vimmutable](packages/vimmutable) | immutable 5.2.1 | Preserves Sass value equality and iteration order with private snapshots, including colliding map keys. | [Caller checks](scripts/sass-helpers-conformance#values), [measurements](packages/vimmutable/bench/results) |
| [vcolorjs-io](packages/vcolorjs-io) | colorjs.io 0.7.1 | Keeps explicitly supplied hues and suppresses spurious hue from rounding when converting neutral Lab gray to HSL or HWB. | [Caller checks](scripts/sass-helpers-conformance#color-values), [measurements](packages/vcolorjs-io/bench/results) |
| [vbufbuild-protobuf](packages/vbufbuild-protobuf) | @bufbuild/protobuf 2.17.0 | Links generated Sass descriptors and preserves unknown fields, nullable channels and nested values across binary round trips. | [Caller checks](scripts/sass-helpers-conformance#protocol), [measurements](packages/vbufbuild-protobuf/bench/results) |
| [vrxjs](packages/vrxjs) | rxjs 7.8.2 | Routes compiler packets, handles callbacks and detaches subscriptions on exit without tslib. | [Caller checks](scripts/sass-helpers-conformance#streams), [measurements](packages/vrxjs/bench/results) |
| [vrolldown-pluginutils](packages/vrolldown-pluginutils) | @rolldown/pluginutils 1.1.2 | Preserves query suffixes in Vite filters. Repeated checks of global and sticky expressions are independent of the previous module. | [Caller checks](scripts/vite-react-conformance#filters), [measurements](packages/vrolldown-pluginutils/bench/results) |
| [vdetect-libc](packages/vdetect-libc) | detect-libc 2.1.2 | Chooses Linux native bindings without spawning a shell. With no ldd or runtime report, identifies the 32-bit ARM musl loader where 2.1.2 returns unknown. | [Caller checks](scripts/vite-react-conformance#libc), [measurements](packages/vdetect-libc/bench/results) |
| [voxc-project-types](packages/voxc-project-types) | @oxc-project/types 0.165.1 | Type Rolldown parser output and visitor callbacks with discriminated syntax nodes. Plain JS can omit TypeScript-only fields. | [Caller checks](scripts/build-types-conformance#voxc-project-types), [measurements](packages/voxc-project-types/bench) |
| [vcsstype](packages/vcsstype) | csstype 3.2.4 | Check React styles, fallback values and pseudo-selectors without an open property index. | [Caller checks](scripts/build-types-conformance#vcsstype), [measurements](packages/vcsstype/bench) |
| [vreact-types](packages/vreact-types) | @types/react 19.3.4 | Map HTML and SVG props to native DOM targets. Check hooks, ref cleanup and style objects with vcsstype. | [Caller checks](scripts/react-types-conformance#vreact-types), [measurements](packages/vreact-types/bench) |
| [vreact-dom-types](packages/vreact-dom-types) | @types/react-dom 19.3.0 | Use one React type identity for mounted roots, portals, error handlers and static markup. | [Caller checks](scripts/react-types-conformance#vreact-dom-types), [measurements](packages/vreact-dom-types/bench) |
| [vtiptap-extension-text-align](packages/vtiptap-extension-text-align) | @tiptap/extension-text-align 3.35.3 and 2.11.7 | Aligns headings and paragraphs in one selection. Checks saved values against allowed alignment keywords before emitting a style, including on the 2.x host. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-text-align/bench/results) |
| [vtiptap-extension-link](packages/vtiptap-extension-link) | @tiptap/extension-link 3.35.3 and 2.11.7 | Keeps the SimpleEditor link popover, selection and paste behavior. Checks URL schemes when rendering saved marks and detects common web and email links without linkifyjs. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-link/bench/results) |
| [vtiptap-extension-typography](packages/vtiptap-extension-typography) | @tiptap/extension-typography 3.35.3 and 2.11.7 | Preserves all 22 editor typing rules. Prevents repeated scans inside long numbers when checking for multiplication. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-typography/bench/results) |
| [vtiptap-extension-image](packages/vtiptap-extension-image) | @tiptap/extension-image 3.35.3 and 2.11.7 | Preserves uploaded image positions, filenames and the host schema on reload. Checks the data URL opt-in even for mixed case and leading whitespace. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-image/bench/results) |
| [vtiptap-extension-task-item](packages/vtiptap-extension-task-item) | @tiptap/extension-task-item 3.35.3 and 2.11.7 | Keeps the app’s checkbox indicator visible and puts its accessible name on the input. Refreshes that name when task text changes and excludes nested task labels. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-task-item/bench/results) |
| [vtiptap-extension-task-list](packages/vtiptap-extension-task-list) | @tiptap/extension-task-list 3.35.3 and 2.11.7 | Uses the host editor’s list command for the checklist toolbar, keyboard shortcut and saved list schema. No additional list runtime. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-task-list/bench/results) |
| [vtiptap-extension-bold](packages/vtiptap-extension-bold) | @tiptap/extension-bold 3.35.3 and 2.27.2 | Preserves nested formatting when an imported weight clears bold. Handles toolbar selections and double delimiters through one editor instance. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-bold/bench/results) |
| [vtiptap-extension-italic](packages/vtiptap-extension-italic) | @tiptap/extension-italic 3.35.3 and 2.27.2 | Preserves bold spans when normal font style clears italics. Handles mixed toolbar selections and single delimiters in the same editor. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-italic/bench/results) |
| [vtiptap-extension-strike](packages/vtiptap-extension-strike) | @tiptap/extension-strike 3.35.3 and 2.27.2 | Keeps underline and strikethrough together on paste. Matches complete CSS keywords so a variable name containing line-through alone cannot add the mark. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-strike/bench/results) |
| [vtiptap-extension-code](packages/vtiptap-extension-code) | @tiptap/extension-code 3.35.3 and 2.27.2 | Typing or pasting inline code in 2.27.2 can delete the character before the opening backtick or split an emoji. VPM preserves that text on both hosts, matching 3.35.3. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-code/bench/results) |
| [vtiptap-extension-code-block](packages/vtiptap-extension-code-block) | @tiptap/extension-code-block 3.35.3 | Preserves whitespace and language through HTML and JSON. Invalid VS Code metadata falls back to regular paste. Outdenting a selection of spaces can remove the whole selection safely. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-code-block/bench/results) |
| [vtiptap-extension-blockquote](packages/vtiptap-extension-blockquote) | @tiptap/extension-blockquote 3.35.3 | Wraps selected blocks, preserves mixed formatting and lifts a later paragraph on Backspace without joining it to its neighbor. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-blockquote/bench/results) |
| [vtiptap-extension-heading](packages/vtiptap-extension-heading) | @tiptap/extension-heading 3.35.3 | A single typing rule respects exactly the enabled heading levels. With levels 4, 1, 2 a single hash creates H1. Upstream turns it into H4. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-heading/bench/results) |
| [vtiptap-extension-paragraph](packages/vtiptap-extension-paragraph) | @tiptap/extension-paragraph 3.35.3 | Register the paragraph before other blocks so empty documents, list items and divider exits use a paragraph. Keep alignment and inline formatting on a switch back from a heading. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-paragraph/bench/results) |
| [vtiptap-extension-hard-break](packages/vtiptap-extension-hard-break) | @tiptap/extension-hard-break 3.35.3 | Insert an unmarked break and restore only marks the host permits across splits. Keep code exits and inline breaks separate, including the keyboard shortcuts. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-hard-break/bench/results) |
| [vtiptap-extension-document](packages/vtiptap-extension-document) | @tiptap/extension-document 3.35.3 | Require one or more blocks and let the host schema select the default block. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-document/bench/results) |
| [vtiptap-extension-text](packages/vtiptap-extension-text) | @tiptap/extension-text 3.35.3 | Use the host text node directly. Formatting and escaping stay with the editor schema and serializer. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-text/bench/results) |
| [vtiptap-extension-list](packages/vtiptap-extension-list) | @tiptap/extension-list 3.35.3 | Keep first-item HTML marker styles and consecutive letters across z to aa. Preserve Roman precedence and reject unsafe numeric starts. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-list/bench/results) |
| [vtiptap-pm](packages/vtiptap-pm) | @tiptap/pm 3.35.3 | Use VPM’s gap and drop cursors on the editor’s existing selection registry. Omit the unused changeset and inputrules packages. | [Editor checks](scripts/tiptap-host-conformance) · [Measurements](packages/vtiptap-pm/bench/results) |
| [vtiptap-react](packages/vtiptap-react) | @tiptap/react 3.35.3 | Share the editor through React context, preserve selection and upload views on rerenders and dispose portals when the editor closes. | [Editor checks](scripts/tiptap-host-conformance) · [Measurements](packages/vtiptap-react/bench/results) |
| [vtiptap-extensions](packages/vtiptap-extensions) | @tiptap/extensions 3.35.3 | Bind undo, redo and cursors to the editor’s existing ProseMirror runtime. Keep automatic trailing blocks optional. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extensions/bench/results) |
| [vtiptap-starter-kit](packages/vtiptap-starter-kit) | @tiptap/starter-kit 3.35.3 | Shares sixteen VPM packages with the editor and imports list and cursor tools directly, avoiding six forwarding packages. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-starter-kit/bench/results) |
| [vtiptap-extension-horizontal-rule](packages/vtiptap-extension-horizontal-rule) | @tiptap/extension-horizontal-rule 3.35.3 | Keeps surrounding text when inserting a divider. Places the cursor in the following block and reuses an existing heading or paragraph. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-horizontal-rule/bench/results) |
| [vtiptap-extension-underline](packages/vtiptap-extension-underline) | @tiptap/extension-underline 3.35.3 and 2.11.7 | Matches a full CSS underline keyword, even alongside a strikethrough. Both upstream versions also match invalid substrings such as `notunderline`. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-underline/bench/results) |
| [vtiptap-extension-highlight](packages/vtiptap-extension-highlight) | @tiptap/extension-highlight 3.35.3 and 2.11.7 | Round-trips the toolbar’s CSS variables through JSON and HTML. Rejects extra CSS declarations in color values. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-highlight/bench/results) |
| [vtiptap-extension-subscript](packages/vtiptap-extension-subscript) | @tiptap/extension-subscript 3.35.3 and 2.11.7 | Converts `vertical-align: sub` to `<sub>`. Uses the host editor’s commands, keyboard bindings and attribute merging. The sibling mark is optional. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-subscript/bench/results) |
| [vtiptap-extension-superscript](packages/vtiptap-extension-superscript) | @tiptap/extension-superscript 3.35.3 and 2.11.7 | Converts `vertical-align: super` to `<sup>`. Uses the host editor’s commands, keyboard bindings and attribute merging. The sibling mark is optional. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vtiptap-extension-superscript/bench/results) |
| [vtailwindcss-node](packages/vtailwindcss-node) | @tailwindcss/node 4.3.5 | Loads imports and plugins from their owning files. Local plugin edits refresh the module. VPM generates and composes optimized maps. The compiler and Lightning CSS are peers. | [Build checks](scripts/tailwind-build-conformance) · [Benchmarks](packages/vtailwindcss-node/bench/results) |
| [vtailwindcss-vite](packages/vtailwindcss-vite) | @tailwindcss/vite 4.3.5 | Tracks scanned sources and stylesheet dependencies per entry. Reuses the compiler for new classes and reloads changed CSS or plugins. Vite and the Oxide scanner remain peers. | [Build checks](scripts/tailwind-build-conformance) · [Benchmarks](packages/vtailwindcss-vite/bench/results) |
| [vmagic-string](packages/vmagic-string) | magic-string 1.5.4 | Preserves original UTF-16 positions, skips the edit list for unchanged CSS and rejects partial overlaps atomically. Tailwind CSS and composed maps match the control. | [Optimizer checks](scripts/build-edits-conformance#tailwind-css-edits) · [Benchmarks](packages/vmagic-string/bench/results) |
| [vestree-walker](packages/vestree-walker) | estree-walker 3.0.3 and 2.0.2 | Iterative sync and async edits walk 40,000 nested nodes, skip inherited fields and reject ancestor cycles. Rollup scopes match. The SVG filter itself never walks a tree. | [Caller comparison](scripts/build-edits-conformance#estree-traversal) · [Benchmarks](packages/vestree-walker/bench/results) |
| [vestree-types](packages/vestree-types) | @types/estree 1.0.11 | Keep the extension point open for syntax tools and discriminate the supported binding patterns. Exercise real Rollup scope and name extraction on parser output. | [Caller checks](scripts/build-types-conformance#vestree-types), [measurements](packages/vestree-types/bench) |
| [vwebxr-types](packages/vwebxr-types) | @types/webxr 0.5.24 | Keep browser XR declarations opt-in. Type the Three.js renderer and session boundary without adding a runtime dependency. | [Caller checks](scripts/build-types-conformance#vwebxr-types), [measurements](packages/vwebxr-types/bench) |
| [vjsdom](packages/vjsdom) | jsdom 31.3.0 and app 27.4.0 | Build isolated test windows with VPM HTML, CSS and selectors. Exercise controlled fields, accessibility queries and print previews without a browser or a runtime dependency on jsdom. | [Caller checks](scripts/testing-library-conformance#test-windows), [measurements](packages/vjsdom/bench/results) |
| [vparse5](packages/vparse5) | parse5 8.1.1 | Use ventities for text and attribute processing. Build directly through the caller’s tree adapter and serialize iteratively. | [Caller checks](scripts/testing-library-conformance/parse5-contract.cjs), [measurements](packages/vparse5/bench/results) |
| [vws](packages/vws) | ws 8.23.4 | Client-only transport using Node HTTP and HTTPS upgrades. Bound message assembly and distinguish text and binary deliveries. | [Caller checks](scripts/testing-library-conformance/ws-contract.cjs), [measurements](packages/vws/bench/results) |
| [vxmlbuilder](packages/vxmlbuilder) | xmlbuilder 15.1.1 and 11.0.1 | One iterative XML writer serves plist and the older xml2js builder. Validates XML characters and keeps formatting separate from text values. | [Caller checks](scripts/plist-conformance#xml-writer), [measurements](packages/vxmlbuilder/bench/results) |
| [vplist](packages/vplist) | plist 6.0.2 and 3.1.0 | The installed 3.1.0 encoder includes neighboring bytes of a typed array view and its reader rounds large integers. VPM preserves only the selected bytes and exact 64-bit integers, while retaining Buffer output for native-run. | [Caller checks](scripts/plist-conformance#apple-property-lists), [measurements](packages/vplist/bench/results) |
| [vsax](packages/vsax) | sax 2.0.1, 1.5.0 and 1.1.4 | One strict parser over vsaxes serves xml2js and elementtree. Rejects duplicate attributes that both installed SAX versions silently discard. | [Caller checks](scripts/sax-conformance), [measurements](packages/vsax/bench/results) |
| [vmsw](packages/vmsw) | msw 2.7.5 | Uses browser APIs for literal and named routes, JSON responses and per-client worker activation. Reuses the existing worker protocol and includes an independent same-origin worker. | [Caller checks](scripts/msw-conformance#worker-lifecycle), [measurements](packages/vmsw/bench/results) |
| [vcliui](packages/vcliui) | cliui 8.0.1 | Lays out MSW help and examples with VPM terminal widths, wrapping and ANSI handling. Prevents an earlier render from locking a shared column to a narrow width. | [Caller checks](scripts/terminal-layout-conformance#msw-commands), [measurements](packages/vcliui/bench/results) |
| [vy18n](packages/vy18n) | y18n 5.0.8 | Resolves dash-separated locales such as `fr-CA`, keeps the locale property current and treats inherited names as ordinary keys. Reads catalogs without writing files. | [Caller checks](scripts/terminal-layout-conformance#command-locales), [measurements](packages/vy18n/bench/results) |
| [vescalade](packages/vescalade) | escalade 3.2.0 | Finds the nearest manifest from a file or directory. Stops on a match, propagates filesystem errors and rejects accidental async callbacks in the sync API. | [Caller checks](scripts/terminal-layout-conformance#project-discovery), [measurements](packages/vescalade/bench/results) |
| [vyargs](packages/vyargs) | yargs 17.7.2 | Scopes flags to each invocation. The MSW command keeps the last normalized directory when repeated `--cwd` makes the pinned parser throw. No command-directory discovery. | [Caller checks](scripts/terminal-layout-conformance#msw-command), [measurements](packages/vyargs/bench/results) |
| [vminipass](packages/vminipass) | minipass 7.1.3 | Independent zero-dependency synchronous byte/string/object stream with a head-cursor queue, backpressure, collectors, abort and iterator cleanup. Unchanged glob/path-scurry callers, 30 upstream regression files and 50,000 generated operations. [Scope](packages/vminipass/README.md), [measurements](packages/vminipass/bench/README.md). |
| [vpath-scurry](packages/vpath-scurry) | path-scurry 3.0.0; app 2.0.2 | Independent cached filesystem paths and iterative traversal using vlru-cache/vminipass. Coalesced directory reads, symlink cycles, Windows 3 root semantics, and corrected resolution after chdir. Unchanged glob callers and selected upstream tests. [Scope](packages/vpath-scurry/README.md), [measurements](packages/vpath-scurry/bench/README.md). |
| [vresvg](packages/vresvg) | @resvg/resvg-js 2.6.2 app-used handwriting API | Independent shared rasterizer: rounded pen strokes, fractional viewBox sizing and tall-page PNGs; no native addon or platform binaries. Explicit SVG subset, upstream pixel controls and unchanged application caller checks. [Scope](packages/vresvg/README.md), [measurements](packages/vresvg/bench/README.md). |
| [vglob](packages/vglob) | glob 14.0.6; app 13.0.6 and backend 10.5.0 | Independent shared sync/async filesystem matching using VPM matching, paths and streams. Backpressure, abort, subtree pruning and bounded symlink cycles; 5,538 differential checks and unchanged rimraf cleanup callers. [Scope](packages/vglob/README.md), [measurements](packages/vglob/bench/README.md). |
| [vrimraf](packages/vrimraf) | rimraf 6.1.4; app 6.1.3 and SDK 5.0.10 | Independent cleanup with lazy VPM glob matching. Whole-batch validation, permanent root protection, overlap deduplication, filter/cancellation traversal and unchanged Capacitor archive cleanup checks. [Scope](packages/vrimraf/README.md), [measurements](packages/vrimraf/bench/README.md). |
| [vjsonfile](packages/vjsonfile) | jsonfile 6.2.1 | Independent callback/Promise/sync JSON file I/O with zero package dependencies. Literal line endings, receiver-preserving filesystem adapters, serialization-before-open behavior and fs-extra helper exports. All 50 upstream tests, 438 comparisons and unchanged Capacitor config callers pass. [Scope](packages/vjsonfile/README.md), [measurements](packages/vjsonfile/bench/README.md). |
| [vfs-extra](packages/vfs-extra) | fs-extra 11.4.1; app 11.3.4 and Ionic 9.1.0 | Independent shared sync/async filesystem conveniences above vjsonfile. Guards overlapping trees and symlink targets, preserves native descriptor/callback behavior, and passes unchanged Capacitor asset/config/Swift workflows. [Scope](packages/vfs-extra/README.md), [measurements](packages/vfs-extra/bench/README.md). |
| [venv-paths](packages/venv-paths) | env-paths 4.0.0; app 2.2.1 | Independent platform data/config/cache/log/temp directories with current name validation and zero package dependencies. CommonJS compatibility, live environment overrides, OS contract comparisons and unchanged Capacitor config/IPC callers. [Scope](packages/venv-paths/README.md), [measurements](packages/venv-paths/bench/README.md). |
| [vis-docker](packages/vis-docker) | is-docker 4.0.0; app 2.2.1 | Independent cached Docker filesystem detection, including mountinfo evidence on cgroup v2. Zero package dependencies; CJS/ESM and original-name CLI; unchanged open/is-wsl caller comparisons. [Scope](packages/vis-docker/README.md), [measurements](packages/vis-docker/bench/README.md). |
| [vis-inside-container](packages/vis-inside-container) | is-inside-container 1.0.0 | Independent cached Podman marker detection above vis-docker. Current WSL caller, CJS/ESM, silent CLI and complete packed VPM closure verified. [Scope](packages/vis-inside-container/README.md), [measurements](packages/vis-inside-container/bench/README.md). |
| [vpath-key](packages/vpath-key) | path-key 4.0.0; app 3.1.1 | Independent reverse ASCII scan preserves Windows key spelling/order without reading environment values. Zero dependencies; unchanged cross-spawn resolver and packed dual-module consumers tested. [Measurements](packages/vpath-key/bench/README.md). |
| [vshebang-regex](packages/vshebang-regex) | shebang-regex 4.0.0; app 3.0.0 | Independent first-line interpreter marker/body matcher; explicit line terminators, no stateful flags or runtime dependencies. 8,192 differential scripts and unchanged shebang-command/cross-spawn readers pass on Node/Bun; packed CJS/ESM and strict types verified. No measured speed difference. [Measurements](packages/vshebang-regex/bench/README.md). |
| [vdefine-lazy-prop](packages/vdefine-lazy-prop) | define-lazy-prop 3.0.0 | Independent lazy accessors with assignment-before-read and retry behavior; dual module entries and symbol/numeric key declarations. Current/app opener callers, generated descriptor operations and exact archives pass. [Measurements](packages/vdefine-lazy-prop/bench/README.md). |
| [vsisteransi](packages/vsisteransi) | sisteransi 2.0.0 | Independent terminal sequences; fixes explicit row zero, validates counts and bounds repeated output. 55,958 byte comparisons, unchanged Prompts/Clack callers and exact archives pass. [Measurements](packages/vsisteransi/bench/README.md). |
| [visexe](packages/visexe) | isexe 4.0.0; app 2.0.0 | Independent executable discovery with current groups/root semantics, no per-call Set and correct explicit Windows PATHEXT parsing on POSIX. 2,696 comparisons and packed consumers pass. [Measurements](packages/visexe/bench/README.md). |
| [vwhich](packages/vwhich) | which 7.0.0; app 2.0.2 | Independent ordered PATH lookup over visexe. Fixes the CLI discarding commands after `--`; current/app controls, unchanged cross-spawn resolution, simulated Windows candidates and packed consumers pass. [Measurements](packages/vwhich/bench/README.md). |
| [vshebang-command](packages/vshebang-command) | shebang-command 2.0.0 | Independent extraction over vshebang-regex with fewer temporary arrays. All 2,016 generated cases and eight unchanged cross-spawn reader cases match upstream on Node/Bun; packed installs and types pass. [Measurements](packages/vshebang-command/bench/README.md). |
| [vcross-spawn](packages/vcross-spawn) | cross-spawn 8.0.0; app 7.0.6 | Independent native process wrapper and Windows command preparation over two VPM helpers, with legacy callable aliases. No parent cwd mutation or exit-code-based ENOENT guessing. Real processes, unchanged Ionic callers, 1,473 Windows-shaped comparisons and packed consumers pass; native Windows CI added. [Measurements](packages/vcross-spawn/bench/README.md): preparation improves, process-startup difference is unestablished. |
| [vsignal-exit](packages/vsignal-exit) | signal-exit 4.1.0; app 3.0.7 | Independent zero-dependency process cleanup, shared-copy signal handling and Ionic callable alias. Idempotent unsubscribe and snapshot dispatch in VPM-created hubs preserve neighboring cleanups; later instrumentation survives reload. A native bridge fixes missing Bun natural/error-exit cleanup. Isolated exits, mixed copies, unchanged callers and packed consumers pass. [Measurements](packages/vsignal-exit/bench/README.md): Node loaded registration improves; other timing comparisons are unestablished, including a higher Bun full load/unload median. |
| [vforeground-child](packages/vforeground-child) | foreground-child 4.0.3; app 3.3.1 | Independent native child lifecycle over vsignal-exit. IPC-disconnect watchdog handles abrupt parent death; retained parents preserve existing IPC listeners and release owned hooks even after errors/rejected cleanup. Real termination/IPC/watchdog tests, unchanged glob CLI, current/app controls and packed consumers pass. [Measurements](packages/vforeground-child/bench/README.md); complete lifecycle changes are not established. |
| [vpackage-json-from-dist](packages/vpackage-json-from-dist) | package-json-from-dist 1.0.1 | Independent zero-dependency manifest lookup and fresh JSON loading. Corrects direct-dist fallback, malformed store paths and Windows slash normalization. 1,730 path/JSON comparisons, unchanged glob/rimraf CLI callers and packed consumers pass. [Measurements](packages/vpackage-json-from-dist/bench/README.md): source/URL path lookup costs more, Bun installed lookup improves, and fresh reads show no established change. |
| [visaacs-cliui](packages/visaacs-cliui) | @isaacs/cliui 9.0.0; app 8.0.2 | Independently written terminal help layout with owned width/stripping helpers and native grapheme segmentation; no vendored upstream helpers. Current and legacy entries pass unchanged jackspeak/glob callers and 2,400 comparisons. Preserves colored hard-wrap text lost by 9.0.0, fixes centered-column expansion and avoids input mutation. [Measurements](packages/visaacs-cliui/bench/README.md): updated integration measurements retain improvements and overhead. |
| [vjackspeak](packages/vjackspeak) | jackspeak 4.2.3; app 3.4.3 | Independent parser/configuration/help layer over native parseArgs and visaacs-cliui. Current/app parsing, pinned field validation, unchanged glob CLI and installed consumers pass. Corrects stale environment defaults, reserved aliases after failed registration and unchecked selected defaults. [Measurements](packages/vjackspeak/bench/README.md) retain overhead and improvements separately. |
| [vglob-bin](packages/vglob-bin) | glob-bin 1.1.0; app glob 10.5.0 CLI | Independent command over the 15-package VPM closure. Corrects cwd literal detection, command cwd and the ignored backslash-separator flag. Current/app CLI comparisons, actual shell/child checks and exact archive installs pass. Bounded output buffering and clean failure handling; [measurements](packages/vglob-bin/bench/README.md). |
| [vstrip-ansi](packages/vstrip-ansi) | strip-ansi 7.2.0 / ansi-regex 6.6.0; app 6.0.1 | Independent dependency-free scanner. Corrects omitted C1-only strings and provides consistent Node/Bun results where native stripping differs. 80,209 comparisons, all eight upstream tests, unchanged Ionic formatting and fresh archives pass. [Measurements](packages/vstrip-ansi/bench/README.md) record gains and overhead separately. |
| [vget-east-asian-width](packages/vget-east-asian-width) | get-east-asian-width 1.7.0 / Unicode 18.0.0 | Independently generated, dependency-free page lookup for both public functions. All 1,114,112 code points match normative data and current upstream; 6,102 unchanged string-width caller comparisons, upstream tests, types and fresh archives pass. [Measurements](packages/vget-east-asian-width/bench/README.md). CLI caller integration remains separate. |
| [vstring-width](packages/vstring-width) | string-width 9.0.0; app width 4/5 | Independent cluster-aware width over VPM ANSI and Unicode leaves. All 466 original upstream groups, 36,348 mixed-script comparisons and unchanged Ionic callers pass. Corrects C1-only payload widths. [Measurements](packages/vstring-width/bench/README.md). |
| [vis-wsl](packages/vis-wsl) | is-wsl 3.1.1; app 2.2.0 | Independent import-time WSL detection with custom-kernel markers and container exclusion. Entire runtime closure is VPM; 384 contracts and unchanged open caller checks. [Scope](packages/vis-wsl/README.md), [measurements](packages/vis-wsl/bench/README.md). |
| [vbabel-helper-validator-option](packages/vbabel-helper-validator-option) | @babel/helper-validator-option 7.29.7 | Independent option validation and spelling suggestions verified through Babel Core and both compilation-targets callers. [Measurements](packages/vbabel-helper-validator-option/bench/results/README.md). |
| [vbabel-code-frame](packages/vbabel-code-frame) | @babel/code-frame 7.29.7; app 7.29.0 | Independent Babel source excerpts and highlighting with VPM tokenizer, identifiers and colors. Corrects tab alignment and multiline marker widths. [Measurements](packages/vbabel-code-frame/bench/results/README.md). |
| [vjs-tokens](packages/vjs-tokens) | js-tokens 4.0.0 | Tokenizes JavaScript for Babel build diagnostics, with parity checks for highlighted text and source locations through both installed code-frame versions. [Measurements](packages/vjs-tokens/bench/results/README.md). |
| [vgensync](packages/vgensync) | gensync 1.0.0-beta.2 | Drives Babel Core’s generator-based configuration and file builds through sync, promise and callback entry points. [Measurements](packages/vgensync/bench/results/README.md). |
| [vbabel-helper-string-parser](packages/vbabel-helper-string-parser) | @babel/helper-string-parser 7.29.15 and app 7.27.1 / 7.29.7 | Cooks Babel template elements, tracks source positions and flags invalid tagged escapes. [Measurements](packages/vbabel-helper-string-parser/bench/results/README.md). |
| [vbabel-helper-validator-identifier](packages/vbabel-helper-validator-identifier) | @babel/helper-validator-identifier 7.29.7 and app 7.28.5 | Unicode 17 identifier and keyword checks for Babel Types. [Measurements](packages/vbabel-helper-validator-identifier/bench/results/README.md). |
| [vjsesc](packages/vjsesc) | jsesc 3.1.0 | Independent string and number escaping for Babel’s generator. [Measurements](packages/vjsesc/bench/results/README.md). |
| [vconvert-source-map](packages/vconvert-source-map) | convert-source-map 2.0.0 | Reads and emits inline annotations for Babel. Zero dependencies. [Measurements](packages/vconvert-source-map/bench/results/README.md) |
| [vgen-mapping](packages/vgen-mapping) | @jridgewell/gen-mapping 0.3.13 | Generates maps for Babel and remapping, preserving duplicate source indexes on import. [Measurements](packages/vgen-mapping/bench/results/README.md) |
| [vremapping](packages/vremapping) | @jridgewell/remapping 2.3.5 | Composes build maps through VPM tracing and generation. Iterative traversal supports deeply chained transforms. [Measurements](packages/vremapping/bench/results/README.md) |
| [vtrace-mapping](packages/vtrace-mapping) | @jridgewell/trace-mapping 0.3.31 | Traces flat source maps through Babel, gen-mapping and remapping using the VPM resolver and codec. [Measurements](packages/vtrace-mapping/bench/results/README.md) |
| [vresolve-uri](packages/vresolve-uri) | @jridgewell/resolve-uri 3.1.3 | Resolves original source locations for trace-mapping. [Measurements](packages/vresolve-uri/bench/results/README.md) |
| [vsourcemap-codec](packages/vsourcemap-codec) | @jridgewell/sourcemap-codec 1.6.0 | Encodes and decodes the mappings field used by the frontend build. [Measurements](packages/vsourcemap-codec/bench/results/README.md) |
| [vsource-map-js](packages/vsource-map-js) | source-map-js 1.2.4 (app 1.2.1) | Independent flat CSS source-map generation, lookup and composition. Both unchanged CSS callers pass on Node and Bun. Single-pass decoding cuts first lookup time by 66% on Node and 76% on Bun against 1.2.4. Warm lookups retain their advantage. [Measurements](packages/vsource-map-js/bench/results/README.md). |
| [vpicocolors](packages/vpicocolors) | picocolors 1.1.1 | Independent zero-dependency terminal colors, environment detection and inert browser entry. Restores early closing escapes; unchanged PostCSS diagnostics, 4,018 formatting cases, 1,728 environments, archives and types checked. [Measurements](packages/vpicocolors/bench/results/README.md). |
| [vdecko](packages/vdecko) | decko 1.2.0 | Independent function wrappers and legacy decorators with zero runtime dependencies. Safe prototype-looking cache keys and reentrant/error-safe delayed callbacks. Unchanged Redoc history/scroll services verified; not yet adopted. | [Contracts](scripts/decko-conformance/README.md), [measurements](packages/vdecko/bench/results/README.md) The recorded Redoc viewer was removed in app main `211e2186`; caller checks are historical. |
| [vtype-fest](packages/vtype-fest) | type-fest 4.40.0 with a 6.0.3 comparison | Dependency-free PartialDeep declarations for the 29 direct imports. Preserves complete array items by default and exports the legacy type path in NodeNext and Bundler modes. [Published and verified](scripts/release-verification/2026-12-19.json). [Compiler measurements](packages/vtype-fest/bench/README.md). |
| [vfirebase-util](packages/vfirebase-util) | @firebase/util 1.15.4 and 1.14.0 | Independent client helpers. Late subscribers receive terminal notifications, invalid ports fail early and query values retain embedded equals signs. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-util/bench/results/README.md) |
| [vfirebase-component](packages/vfirebase-component) | @firebase/component 0.7.6 and 0.7.1 | Independent SDK service registration. Failed factories reject waiting callers and allow retries. Handles aliases requested before registration. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-component/bench/results/README.md) |
| [vfirebase-app](packages/vfirebase-app) | @firebase/app 0.16.8 and 0.14.9 | Web client startup and service lookup. Conflict errors omit configuration values and concurrent deletion shares cleanup. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-app/bench/results/README.md) |
| [vfirebase-app-compat](packages/vfirebase-app-compat) | @firebase/app-compat 0.5.24 and 0.5.9 | The namespaced web API shares modular clients. Deleting a modular client invalidates its compatibility wrapper even after name reuse. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-app-compat/bench/results/README.md) |
| [vfirebase-app-types](packages/vfirebase-app-types) | @firebase/app-types 0.9.6 and 0.9.3 | Read-only client identity and typed registration hooks. The private subpath resolves in NodeNext ESM without an extension. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-app-types/bench/README.md) |
| [vfirebase-auth](packages/vfirebase-auth) | @firebase/auth 1.13.13 and 1.12.1 | Concurrent callers share token refresh. Stale login responses cannot revive a signed-out session. Direct browser tokens support sign-in and linking. Only the popup fallback needs a callback route. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-auth/bench/results/README.md) |
| [vfirebase-auth-types](packages/vfirebase-auth-types) | @firebase/auth-types 0.13.2 and 0.13.0 | Typed web and native sign-in, provider linking, signed-out listeners and token access. Typed object listeners retain nullability. Custom claim values need narrowing. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-auth-types/bench/README.md) |
| [vfirebase-storage](packages/vfirebase-storage) | @firebase/storage 0.14.7 and 0.14.1 | Modular uploads confirm the destination and size before success. Resumed requests use server offsets and refuse redirects. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-storage/bench/results/README.md) |
| [vfirebase-storage-types](packages/vfirebase-storage-types) | @firebase/storage-types 0.8.5 and 0.8.3 | Typed file uploads and metadata for boarding passes. Task callbacks preserve result types and progress events accept known values. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-storage-types/bench/README.md) |
| [vfirebase-firestore-types](packages/vfirebase-firestore-types) | @firebase/firestore-types 3.0.5 and 3.0.3 | Live query rows, nullable document reads, typed registration transactions and tag preference batches. Shared typed app and checked merge options. [Checks](scripts/firebase-client-conformance) · [Measurements](packages/vfirebase-firestore-types/bench/README.md) |
| [vfirebase-logger](packages/vfirebase-logger) | @firebase/logger 0.5.2 | Firebase client logging without a runtime dependency. Suppressed diagnostics skip object serialization. Shared settings do not keep clients alive. Checked against 0.5.0 and 0.5.2, including Firebase app and compat in Chrome. [Checks](scripts/firebase-logger-conformance) · [Benchmarks](packages/vfirebase-logger/bench/results/README.md) |
| [vstyleq](packages/vstyleq) | styleq 0.2.1 | Combines compiled class names and inline values. Respects edits to reused inputs, ignores inherited properties and detects circular arrays. [16,000 comparisons](scripts/styleq-conformance) · [Measurements](packages/vstyleq/bench/results/README.md) |
| [vstylex](packages/vstylex) | @stylexjs/stylex 0.18.3 and 0.19.2 | Runtime props for precompiled Astryx components, backed by vstyleq. Includes HTML attribute generation. [Component checks](scripts/stylex-conformance) · [Measurements](packages/vstylex/bench/results/README.md) |
| [vcapacitor-app](packages/vcapacitor-app) | @capacitor/app 8.1.1 and 9.0.2 | Preserves native launch URLs and events. Observes browser visibility only while subscribed. [App link checks](scripts/capacitor-app-conformance) · [Measurements](packages/vcapacitor-app/bench/results/README.md) |
| [vcapacitor-core](packages/vcapacitor-core) | @capacitor/core 8.2.0 and 9.2.0 | Mobile platform checks and plugin calls. Coalesces web loads, shares duplicate registrations and cleans up native listeners once. [Shell simulations](scripts/capacitor-core-conformance) · [Measurements](packages/vcapacitor-core/bench/results/README.md). |
| [vkeycode](packages/vkeycode) | keycode 2.2.1 | Messenger keyboard shortcuts. All 100 numeric names and 121 spellings verified. Handles key-only Escape, respects IME composition and never resolves inherited object members. [Measurements](packages/vkeycode/bench/results/README.md). |
| [vlodash](packages/vlodash) | lodash 4.18.1 and app 4.17.21 | The 23 directly used helpers across 81 source files, including the numeric sidebar wrapper and isEqual subpath. Own-data writes reject prototype traversal. [Measurements](packages/vlodash/bench/results/README.md). |
| [veventemitter3](packages/veventemitter3) | eventemitter3 5.0.4 | Independent synchronous events with zero runtime dependencies; ordered listeners, contexts, once and mutation-safe dispatch. Empty-name removal preserves unrelated events. Unchanged Redoc history/scroll services verified; not yet adopted. | [Contracts](scripts/eventemitter3-conformance/README.md), [measurements](packages/veventemitter3/bench/results/README.md) The recorded Redoc viewer was removed in app main `211e2186`; caller checks are historical. |
| [vcssesc](packages/vcssesc) | cssesc 3.0.0 | Independent CSS string/identifier escaping with zero runtime dependencies; fixes leading-digit duplication under combined options and invalid lone-hyphen identifiers. Unchanged selector-parser callers and native Chrome checks; not yet adopted. | [Tests and contracts](scripts/cssesc-conformance/README.md), [measurements](packages/vcssesc/bench/results/README.md) |
| [vindent-string](packages/vindent-string) | indent-string 6.0.0 and app 4.0.0 | Preserves literal dollar prefixes and CRLF boundaries, including blank lines. Rejects ambiguous repeat counts. | [Jest DOM comparisons](scripts/testing-library-conformance#matcher-indentation), [measurements](packages/vindent-string/bench/results) |
| [vpretty-format](packages/vpretty-format) | pretty-format 30.5.1 and app 27.5.1 | Runs the existing DOM filter plugin and formats nodes across documents. Uses vansi-styles as its only runtime dependency. | [DOM comparisons](scripts/testing-library-conformance#dom-diagnostics), [measurements](packages/vpretty-format/bench/results) |
| [vmin-indent](packages/vmin-indent) | min-indent 1.0.1 | Skips line bodies and stops at a zero margin without collecting one match per line. Includes typed CommonJS and ESM entry points. | [Matcher comparisons](scripts/testing-library-conformance#minimum-indentation), [measurements](packages/vmin-indent/bench/results) |
| [vstrip-indent](packages/vstrip-indent) | strip-indent 4.1.1 and app 3.0.0 | Shares the minimum-width scan and caps compiled margin patterns at 32. The named dedent helper handles whitespace-only input and CR or Unicode line boundaries. | [Caller and boundary checks](scripts/testing-library-conformance#stripping-margins), [measurements](packages/vstrip-indent/bench/results) |
| [vredent](packages/vredent) | redent 4.0.0 and app 3.0.0 | Uses only VPM packages to strip and add indentation. Preserves CRLF and literal dollar prefixes. | [Matcher comparisons](scripts/testing-library-conformance#reindenting-diagnostics), [measurements](packages/vredent/bench/results) |
| [vcss-escape](packages/vcss-escape) | css.escape 1.5.1 | Retains Unicode identifiers and escapes reserved ASCII characters. A pure entry point avoids global installation. | [Browser and form checks](scripts/testing-library-conformance#css-identifiers), [measurements](packages/vcss-escape/bench/results) |
| [vtesting-library-jest-dom](packages/vtesting-library-jest-dom) | @testing-library/jest-dom 8.0.0 and app 6.9.1 | Keeps the formatter bound on Bun and formats the captured attribute only on failure. Covers eight matchers including the contest link assertions. | [Comparisons and Bun regression](scripts/testing-library-conformance#dom-assertions), [measurements](packages/vtesting-library-jest-dom/bench/results) |
| [vxml-name-validator](packages/vxml-name-validator) | xml-name-validator 5.0.0 | Scans XML names and namespace-qualified names with fixed storage. Handles astral characters and standalone surrogates. | [Unicode and jsdom checks](scripts/testing-library-conformance#xml-names), [measurements](packages/vxml-name-validator/bench/results) |
| [vis-potential-custom-element-name](packages/vis-potential-custom-element-name) | is-potential-custom-element-name 1.0.1 | Checks for a hyphen and validates characters in one pass. Keeps registration restrictions in the caller, including reserved SVG names. | [Unicode and registry checks](scripts/testing-library-conformance#custom-element-names), [measurements](packages/vis-potential-custom-element-name/bench/results) |
| [vwhatwg-mimetype](packages/vwhatwg-mimetype) | whatwg-mimetype 5.0.0 and app 4.0.0 | Shares a constructor across both import forms, defers parameter storage and validates chained writes. | [Caller checks](scripts/testing-library-conformance#mime-types), [measurements](packages/vwhatwg-mimetype/bench/results) |
| [vwebidl-conversions](packages/vwebidl-conversions) | webidl-conversions 8.0.1 | Covers 34 argument converters. Repairs lone surrogates with native string operations, normalizes wrapped integer zero and checks the actual backing store of foreign views. | [Caller checks](scripts/testing-library-conformance#web-idl-conversions), [measurements](packages/vwebidl-conversions/bench/results) |
| [vsymbol-tree](packages/vsymbol-tree) | symbol-tree 3.2.4 | Keeps links off caller objects, blocks cycles, counts children directly and repairs sibling ranks on demand. | [Caller checks](scripts/testing-library-conformance#object-trees), [measurements](packages/vsymbol-tree/bench/results) |
| [vdecimal-js](packages/vdecimal-js) | decimal.js 10.6.0 | Uses scaled integers for step alignment, supports all nine rounding modes and bounds decimal expansion. Covers numeric, range and calendar controls. | [Caller checks](scripts/testing-library-conformance#input-arithmetic), [measurements](packages/vdecimal-js/bench/results) |
| [vxmlchars](packages/vxmlchars) | xmlchars 2.2.0 | Shares XML name ranges across point predicates and Unicode expressions. Supports all three saxes imports with typed CommonJS and ESM entry points. | [Caller checks](scripts/testing-library-conformance#xml-characters), [measurements](packages/vxmlchars/bench/results) |
| [vw3c-xmlserializer](packages/vw3c-xmlserializer) | w3c-xmlserializer 5.0.0 | Walks deep subtrees iteratively, skips occupied namespace prefixes and rejects invalid XML attribute characters in strict mode. Uses vxmlchars for character rules. | [Caller checks](scripts/testing-library-conformance#xml-serialization), [measurements](packages/vw3c-xmlserializer/bench/results) |
| [vsaxes](packages/vsaxes) | saxes 6.0.0 | Iterative namespace tracking and fragment resolution for jsdom with shared XML character checks. Standalone Node parsing costs more. | [Caller checks](scripts/testing-library-conformance#xml-events), [measurements](packages/vsaxes/bench/results) |
| [ventities](packages/ventities) | entities 9.0.0, parse5 8.0 and 8.1 | One WHATWG reference table for streaming parse5 and whole-string HTML and XML decoding. Escapes angle brackets in attributes. | [Caller checks](scripts/testing-library-conformance#character-references), [measurements](packages/ventities/bench/results) |
| [vcsstools-css-tokenizer](packages/vcsstools-css-tokenizer) | @csstools/css-tokenizer 4.0.3 and 4.0.0 | Preserves supplementary characters in CSS strings and prevents uppercase exponent-like units from changing a dimension into a number. | [Caller checks](scripts/testing-library-conformance#css-tokenization), [measurements](packages/vcsstools-css-tokenizer/bench/results) |
| [vcsstools-css-parser-algorithms](packages/vcsstools-css-parser-algorithms) | @csstools/css-parser-algorithms 4.0.3 and 4.0.0 | Preserves source text across unfinished nested blocks. Keeps trailing empty comma groups and walks deep trees iteratively. | [Caller checks](scripts/testing-library-conformance#css-component-values), [measurements](packages/vcsstools-css-parser-algorithms/bench/results) |
| [vcsstools-css-calc](packages/vcsstools-css-calc) | @csstools/css-calc 3.4.4 and 3.1.1 | Reduces CSS math over the VPM parser and preserves an escaped dimension where both controls emit scientific notation. | [Caller checks](scripts/testing-library-conformance#css-calculations), [measurements](packages/vcsstools-css-calc/bench/results) |
| [vcsstools-color-helpers](packages/vcsstools-color-helpers) | @csstools/color-helpers 6.1.3 and 6.0.2 | Derives color transforms from the primaries, reuses 148 CSS names, preserves palette inputs during gamut mapping and handles a missing hue at zero chroma. | [Caller checks](scripts/testing-library-conformance#css-color-conversions), [measurements](packages/vcsstools-color-helpers/bench/results) |
| [vcsstools-css-color-parser](packages/vcsstools-css-color-parser) | @csstools/css-color-parser 4.2.8 and 4.0.2 | Parses component values without editing the source tree. Keeps numeric channels intact through formatting and serializes neutral OKLCH without NaN. | [Caller checks](scripts/testing-library-conformance#css-color-parsing), [measurements](packages/vcsstools-css-color-parser/bench/results) |
| [vasamuzakjp-css-color](packages/vasamuzakjp-css-color) | @asamuzakjp/css-color 8.1.0 and 4.1.2 | Shares one VPM color engine across gradient entry points. Keeps currentColor available for inheritance and preserves subtraction signs in unresolved length arithmetic. | [Caller checks](scripts/testing-library-conformance#css-style-resolution), [measurements](packages/vasamuzakjp-css-color/bench/results) |
| [vcsstools-css-syntax-patches-for-csstree](packages/vcsstools-css-syntax-patches-for-csstree) | @csstools/css-syntax-patches-for-csstree 1.1.17 and 1.1.0 | Adds relative color channels and modern display and sizing alternatives without duplicating CSS Tree’s unchanged rules. Rejects zero grid lines and negative gaps. | [Caller checks](scripts/testing-library-conformance#css-syntax-patches), [measurements](packages/vcsstools-css-syntax-patches-for-csstree/bench/results) |
| [vmdn-data](packages/vmdn-data) | mdn-data 2.39.0 and 2.27.1 | Generates the three CSS Tree inputs from local CSS rules and VPM named colors. Tests check the grammar references, actual declarations and both VPM leaves together. | [Caller checks](scripts/testing-library-conformance#css-grammar-data), [measurements](packages/vmdn-data/bench/results) |
| [vcss-tree](packages/vcss-tree) | css-tree 3.2.1 | Builds selector and declaration trees with VPM tokens. Compiles CSS value rules on demand and isolates forked grammars. | [Caller checks](scripts/testing-library-conformance#css-parsing-and-matching), [measurements](packages/vcss-tree/bench/results) |
| [vcssstyle](packages/vcssstyle) | cssstyle 6.2.0 and 5.3.7 | Preserves priorities on unresolved colors, batches declaration replacement and normalizes repeated values with a bounded cache. | [Caller checks](scripts/testing-library-conformance#css-declarations), [measurements](packages/vcssstyle/bench/results) |
| [vacemir-cssom](packages/vacemir-cssom) | @acemir/cssom 0.10.1 and 0.9.31 | Uses live rule lists and vcssstyle declarations, retaining important priorities for unresolved color variables. | [Caller checks](scripts/testing-library-conformance#stylesheet-rules), [measurements](packages/vacemir-cssom/bench/results) |
| [vasamuzakjp-nwsapi](packages/vasamuzakjp-nwsapi) | @asamuzakjp/nwsapi 2.3.9 | Evaluates parsed selectors without generating JavaScript and retains only bounded syntax plans between calls. | [Caller checks](scripts/testing-library-conformance#dom-selector-matching), [measurements](packages/vasamuzakjp-nwsapi/bench/results) |
| [vbidi-js](packages/vbidi-js) | bidi-js 1.1.0 and 1.0.3 | Reads whole Unicode scalars for automatic paragraph direction and skips character reordering work that selectors never read. | [Caller checks](scripts/testing-library-conformance#paragraph-direction), [measurements](packages/vbidi-js/bench/results) |
| [vasamuzakjp-dom-selector](packages/vasamuzakjp-dom-selector) | @asamuzakjp/dom-selector 10.0.10 and 6.8.1 | Reuses compiled selectors after DOM mutations while evaluating live form, focus and direction state. Separates pseudo-element styling from element queries. | [Caller checks](scripts/testing-library-conformance#dom-selector-queries), [measurements](packages/vasamuzakjp-dom-selector/bench/results) |
| [vexodus-bytes](packages/vexodus-bytes) | @exodus/bytes 1.16.0 and 1.15.0 | Resolves standard labels and respects byte view boundaries with independent streaming state and reusable one-shot decoders. | [Caller checks](scripts/testing-library-conformance#byte-decoding), [measurements](packages/vexodus-bytes/bench/results) |
| [vhtml-encoding-sniffer](packages/vhtml-encoding-sniffer) | html-encoding-sniffer 7.0.0 and 6.0.0 | Bounds HTML encoding detection to the first 1,024 bytes and handles XML signatures and incomplete tags as in 7.0.0. | [Caller checks](scripts/testing-library-conformance#html-encoding-detection), [measurements](packages/vhtml-encoding-sniffer/bench/results) |
| [vwhatwg-url](packages/vwhatwg-url) | whatwg-url 17.3.2 and 15.1.0 | Builds mutable records over the native URL parser and isolates URL constructors per jsdom window. This path no longer needs tr46 or a separate Web IDL generator. | [Caller checks](scripts/testing-library-conformance#url-records), [measurements](packages/vwhatwg-url/bench/results) |
| [vdata-urls](packages/vdata-urls) | data-urls 8.0.0 and 6.0.1 | Decodes jsdom inline resources with VPM URL records and MIME types, validating base64 before fast buffer decoding. | [Caller checks](scripts/testing-library-conformance#data-urls), [measurements](packages/vdata-urls/bench/results) |
| [vtldts-core](packages/vtldts-core) | tldts-core 7.6.10 and 7.0.25 | Supplies cookie-domain boundaries with reusable result records and native numeric-host handling. | [Caller checks](scripts/testing-library-conformance#cookie-hostnames), [measurements](packages/vtldts-core/bench/results) |
| [vtldts](packages/vtldts) | tldts 7.6.10 and 7.0.25 | Matches all 10,632 rules in the December 22 snapshot with explicit private-domain behavior for jsdom cookies. | [Caller checks](scripts/testing-library-conformance#cookie-domains), [measurements](packages/vtldts/bench/results) |
| [vtough-cookie](packages/vtough-cookie) | tough-cookie 6.1.1 and 6.0.1 | Implements jsdom document and HTTP cookies using VPM public suffixes and in-memory snapshots. | [Caller checks](scripts/testing-library-conformance#cookie-jars), [measurements](packages/vtough-cookie/bench/results) |
| [vtesting-library-dom](packages/vtesting-library-dom) | @testing-library/dom 10.4.2 and 10.4.1 | Uses VPM semantics and accessible names for live queries, controls, events and async React updates. | [Caller checks](scripts/testing-library-conformance#react-test-queries), [measurements](packages/vtesting-library-dom/bench/results) |
| [vtesting-library-react](packages/vtesting-library-react) | @testing-library/react 16.3.3 and 16.3.2 | Reuses VPM DOM queries for React 19 component and hook tests. Cleans up owned roots without removing caller-owned elements. | [Caller checks](scripts/testing-library-conformance#react-component-tests) · [Measurements](packages/vtesting-library-react/bench/results) |
| [vopen-draft-logger](packages/vopen-draft-logger) | @open-draft/logger 0.3.0 | Filters debug messages before serialization and keeps circular diagnostics from interrupting mock requests. | [Caller checks](scripts/testing-library-conformance#mock-request-logging) · [Measurements](packages/vopen-draft-logger/bench/results) |
| [vrequires-port](packages/vrequires-port) | requires-port 1.0.0 | Resolves URL port defaults with an explicit scheme table for the MSW cookie dependency. | [Caller checks](scripts/testing-library-conformance#requires-port), [measurements](packages/vrequires-port/bench/results) |
| [vquerystringify](packages/vquerystringify) | querystringify 2.2.0 | Retains first-value query semantics and skips malformed fields independently in the url-parse caller. | [Caller checks](scripts/testing-library-conformance#querystringify), [measurements](packages/vquerystringify/bench/results) |
| [vuniversalify](packages/vuniversalify) | universalify 2.0.1 | One receiver-preserving callback bridge for jsonfile and both installed adapter versions. | [Caller checks](scripts/testing-library-conformance#universalify), [measurements](packages/vuniversalify/bench/results) |
| [vset-cookie-parser](packages/vset-cookie-parser) | set-cookie-parser 2.7.2 | Splits combined Set-Cookie fields without consuming date commas for the React Router header merge. | [Caller checks](scripts/testing-library-conformance#set-cookie-parser), [measurements](packages/vset-cookie-parser/bench/results) |
| [vis-node-process](packages/vis-node-process) | is-node-process 1.2.0 | Detects Node and Bun for MSW while tolerating missing and null browser process shims. | [Caller checks](scripts/testing-library-conformance#is-node-process), [measurements](packages/vis-node-process/bench/results) |
| [vopen-draft-until](packages/vopen-draft-until) | @open-draft/until 2.1.0 | Settles MSW request promises, thenables and synchronous failures through one async result path. | [Caller checks](scripts/testing-library-conformance#open-draft-until), [measurements](packages/vopen-draft-until/bench/results) |
| [voutvariant](packages/voutvariant) | outvariant 1.4.3 | Validates handler setup without formatting successful checks and preserves typed failures. | [Caller checks](scripts/testing-library-conformance#outvariant), [measurements](packages/voutvariant/bench/results) |
| [vstrict-event-emitter](packages/vstrict-event-emitter) | strict-event-emitter 0.5.1 | Keeps stable MSW listener snapshots and fixes empty-name clearing and original once-listener removal. | [Caller checks](scripts/testing-library-conformance#strict-event-emitter), [measurements](packages/vstrict-event-emitter/bench/results) |
| [vopen-draft-deferred-promise](packages/vopen-draft-deferred-promise) | @open-draft/deferred-promise 2.2.0 | Keeps the first request result and abort reason consistent even after competing resolution attempts. | [Caller checks](scripts/testing-library-conformance#open-draft-deferred-promise), [measurements](packages/vopen-draft-deferred-promise/bench/results) |
| [vheaders-polyfill](packages/vheaders-polyfill) | headers-polyfill 4.0.3 | Shares the VPM cookie splitter and uses platform headers for mock multipart fields, including values containing colons. | [Caller checks](scripts/testing-library-conformance#headers-polyfill), [measurements](packages/vheaders-polyfill/bench/results) |
| [vpunycode](packages/vpunycode) | punycode 2.3.1 | Encodes and decodes internationalized labels for tr46 with checked integer arithmetic. | [Caller checks](scripts/testing-library-conformance#punycode), [measurements](packages/vpunycode/bench/results) |
| [vlz-string](packages/vlz-string) | lz-string 1.5.0 | Builds Testing Playground URLs with numeric prefix transitions and exact UTF-16 stream output. | [Caller checks](scripts/testing-library-conformance#lz-string), [measurements](packages/vlz-string/bench/results) |
| [vpath-exists](packages/vpath-exists) | path-exists 4.0.0 | Uses native file access for both discovery paths and observes changing symlink targets without caching. | [Caller checks](scripts/testing-library-conformance#path-exists), [measurements](packages/vpath-exists/bench/results) |
| [vp-try](packages/vp-try) | p-try 2.2.0 | Binds Promise.try directly for p-limit jobs, keeping synchronous invocation and rejected throws. | [Caller checks](scripts/testing-library-conformance#p-try), [measurements](packages/vp-try/bench/results) |
| [vis-number](packages/vis-number) | is-number 7.0.0 | Checks primitive glob range endpoints without coercing objects, including padded decimal strings. | [Caller checks](scripts/testing-library-conformance#is-number), [measurements](packages/vis-number/bench/results) |
| [vto-regex-range](packages/vto-regex-range) | to-regex-range 5.0.1 | Partitions signed decimal ranges by prefix and caps the compiled-pattern cache at 256 entries. | [Caller checks](scripts/testing-library-conformance#to-regex-range), [measurements](packages/vto-regex-range/bench/results) |
| [vhas-flag](packages/vhas-flag) | has-flag 4.0.0 | Stops at the first match or option terminator for Sass compiler color flags. | [Caller checks](scripts/testing-library-conformance#has-flag), [measurements](packages/vhas-flag/bench/results) |
| [visobject](packages/visobject) | isobject 3.0.1 | Separates non-array detection from the plain-object policy used by configuration cloning. | [Caller checks](scripts/testing-library-conformance#isobject), [measurements](packages/visobject/bench/results) |
| [vkleur](packages/vkleur) | kleur 4.1.5 and 3.0.3 | Preserves chained terminal colors and restores outer styles in nested Capacitor and prompts output. | [Caller checks](scripts/env-paths-conformance#capacitor-terminal-colors), [measurements](packages/vkleur/bench/results) |
| [vuntildify](packages/vuntildify) | untildify 6.0.0 and 4.0.0 | Preserves complete filenames after a named home prefix, including line terminators lost by 6.0.0. | [Caller checks](scripts/env-paths-conformance#capacitor-home-paths), [measurements](packages/vuntildify/bench/results) |
| [varia-query](packages/varia-query) | aria-query 5.3.2 and app 5.3.0 | Indexes 112 HTML descriptors in both directions, with 139 role property sets. [Four context-sensitive descriptors](scripts/testing-library-conformance#role-queries) now return the role that defined them. Removes the structural equality dependency used by the app’s 5.3.0 copy. [Measurements](packages/varia-query/bench/results) include an unchanged Testing Library scratchpad query. |
| [vansi-styles](packages/vansi-styles) | ansi-styles 7.0.0 and app 5.2.0 | Supports modern underline palettes and the CommonJS style table used by pretty-format. [Testing Library diagnostics](scripts/testing-library-conformance) match byte for byte. Dynamic palette indices and RGB channels must be integers in range. [Local timings](packages/vansi-styles/bench/results) showed no reliable difference. |
| [vdom-accessibility-api](packages/vdom-accessibility-api) | dom-accessibility-api 0.7.1 and app 0.5.16 / 0.6.3 | Zero runtime dependencies. A hidden label referenced directly retains nested text. [Testing Library comparisons](scripts/dom-accessibility-api-conformance) cover 60 shared cases in jsdom and Chrome. [Name computation measurements](packages/vdom-accessibility-api/bench/results/README.md). |
| [vdequal](packages/vdequal) | dequal 2.0.3 | The lite entry matches [Testing Library's ARIA comparisons](scripts/dequal-conformance). Array and record mismatches exit before key enumeration. [Replaying the 6,328 startup comparisons](packages/vdequal/bench/results/README.md) took 63.5% less time on Node and 54.3% less on Bun. The full entry fixes three map and set matching errors. |
| [vtailwindcss-typography](packages/vtailwindcss-typography) | @tailwindcss/typography 0.5.20 and app 0.5.16 | Fixed prose selectors remove all four direct runtime dependencies of the app's plugin. [Chrome comparisons](scripts/tailwindcss-typography-conformance) matched 0.5.20 across 16 scenarios and preserved the site's 13px override. The app stylesheet shrank by 9,724 bytes before minification. [Build measurements](packages/vtailwindcss-typography/bench/results/README.md). |
| [vpostcss-selector-parser](packages/vpostcss-selector-parser) | postcss-selector-parser 7.2.1 and app 6.0.10 | Zero runtime dependencies. [Tailwind Typography](scripts/postcss-selector-parser-conformance) produced byte-identical CSS. The [350-selector pass](packages/vpostcss-selector-parser/bench/results/README.md) took about 85% less time on Node and Bun. |
| [vutil-deprecate](packages/vutil-deprecate) | util-deprecate 1.0.2 | Native server warnings. Browser preferences work without a global shim and tolerate blocked storage. [Tailwind checks](scripts/util-deprecate-conformance) preserve the generated prose styles. [Measurements](packages/vutil-deprecate/bench/results/README.md) show no clear registration change. |
| [vlucide-react](packages/vlucide-react) | lucide-react 1.24.0 and 1.94.0 | 94 original line drawings for reading, contests, Academy, sign-in, toolbar controls and the neutral theme. Preserves accessible titles and avoids nonfinite stroke widths at relative sizes. [Checks](scripts/lucide-react-conformance) · [Measurements](packages/vlucide-react/bench/results/README.md) |
| [vmui-icons-material](packages/vmui-icons-material) | @mui/icons-material 7.2.0 and 9.6.0 | Original drawings for 31 icons, including the Apple sign-in button. Individual modules share the app’s SvgIcon implementation for colors, accessible titles and refs. [Checks](scripts/mui-icons-material-conformance) · [Measurements](packages/vmui-icons-material/bench/results/README.md) |
| [vmui-x-date-pickers](packages/vmui-x-date-pickers) | @mui/x-date-pickers 8.7.0 and 9.20.0 | Clears stale form values on partial date edits and retains the draft for repair. Keeps sub-minute precision and prevents an empty reminder from saving midnight earlier today under disablePast. [Checks](scripts/mui-x-date-pickers-conformance) · [Measurements](packages/vmui-x-date-pickers/bench/results/README.md) |
| [vmui-lab](packages/vmui-lab) | @mui/lab 7.0.0-beta.14 and 9.0.0-beta.11 | Responsive Masonry for notes and notifications, plus activity timelines. Lays out cards independently of paint transforms and keeps focused controls mounted during dismissal. [Browser and app checks](scripts/mui-lab-conformance) · [Measurements](packages/vmui-lab/bench/results/README.md) |
| [vmui-material](packages/vmui-material) | @mui/material 9.5.0; app 7.2.0 control | Independent application subset: 100 components, public color ramps and palette/typography/transitions/theme assembly. Actual theme presets, current/app component contracts, keyboard/focus/DOM retention, forms and overlays are checked on Node/Bun and Chrome. The full app typecheck/build passes in an isolated packed install. The 22-package consumer release uses VPM names and immutable internal URLs; app repinning and signed-in route acceptance remain separate. Unobserved families such as default FilledInput are outside scope. Performance varies by component; no overall speedup claim. [Contract and per-component evidence](packages/vmui-material/README.md), [installation](docs/INSTALLATION.md#material). |
| [vreselect](packages/vreselect) | reselect 5.3.0; app 5.1.1 | Independent stable selector creators, structured outputs, LRU/weak caches, latest generational bounds, counters and development checks. Zero runtime dependencies. Direct production weak-cache traversal and single-input collection reduce dispatch/allocation overhead without strengthening object ownership. Unchanged MUI X8.7 wrapper, custom memoizers, exposed-GC checks, strict types and exact archives pass. Bun controls remain noisy and some medians remain higher; no overall speedup or app adoption claim. [Measurements](packages/vreselect/bench/optimized/README.md). |
| [vmui-system](packages/vmui-system) | @mui/system 9.5.0 | Independent application theme, responsive sx, styled variants/overrides, CSS variables, color and layout primitives over VPM's styling foundations. Current/app Material SSR, responsive RTL/light/dark layouts, focus preservation, hydration and listener cleanup verified on React 19.3.1; [measurements](packages/vmui-system/bench/results/README.md). Pre-hydration scripts and custom scheme persistence remain outside scope. Packaged with vmui-material; app adoption is separate. |
| [vmui-utils](packages/vmui-utils) | @mui/utils 9.5.0 | Independent object/slot/class helpers, DOM ownership, refs, timer/state hooks and current MUI roving navigation. React 19 cleanup, prototype-named data, native focus-visible and unchanged current/app Material callers verified; vclsx is the only runtime dependency. [Measurements](packages/vmui-utils/bench/results/README.md). Legacy focus polyfills/local storage hook excluded. Packaged with vmui-material; app adoption is separate. |
| [vcrypto-js](packages/vcrypto-js) | crypto-js 4.2.0 | Independent SHA256/HMAC and encoding contract used by actual contest version IDs and mock authentication. Standard/native crypto oracles, unchanged app callers, Chrome and strict encodings; no unused cipher suite or runtime dependencies. [Measurements](packages/vcrypto-js/bench/results/README.md). Source built; release/adoption separate. |
| [vvite-tsconfig-paths](packages/vvite-tsconfig-paths) | vite-tsconfig-paths 6.1.1 | Independent app-used alias resolution over vtsconfck and native glob matching; no globrex/debug/compiler dependency. Exact/wildcard precedence, inherited paths, query suffixes, importer filtering and invalidation tested against current/app controls and real Vite builds. [Measurements](packages/vvite-tsconfig-paths/bench/results/README.md). Compiler mode, file logs and automatic parent-workspace discovery excluded; release/adoption pending. |
| [vtsconfck](packages/vtsconfck) | tsconfck 3.1.6 | Independent zero-dependency JSONC discovery, inheritance, solution references and explicit cache for the app's non-compiler path. Root-isolated caches, pending-work invalidation, bounded cycles and non-mutating source metadata; late-created JSON packages resolve on Bun. Both unchanged path-plugin versions build with it. [Measurements](packages/vtsconfck/bench/results/README.md). Native compiler mode/CLI excluded; release/adoption pending. |
| [vhookform-resolvers](packages/vhookform-resolvers) | @hookform/resolvers 7.0.6; app 5.0.1 | Independent Zod 3/4 adapter and nested/native error helpers with no runtime dependencies. Nonmutating issues, safe paths and explicit exception propagation. 240 adapter comparisons, React forms, Chrome, TS7 and exact archives checked. Other schema adapters are outside scope. [Measurements](packages/vhookform-resolvers/bench/results/README.md). Built; release/adoption pending. |
| [vreact-hook-form](packages/vreact-hook-form) | react-hook-form 7.92.0; app 7.56.0 | Independent zero-dependency form state with React 19.3 bindings for WARML steps, calendar, auth and settings. Controlled/nested inputs, native fields, resolver validation, resets and submission; stale validation/reset ownership and safe paths. Node/Bun, Chrome, TS7 and exact archives checked. Field-array/lens APIs and advanced upstream options are outside caller scope; selective subscriptions keep unrelated inputs idle. [Measurements](packages/vreact-hook-form/bench/results/README.md). Built; release/adoption pending. |
| [vmoment](packages/vmoment) | moment 2.31.0; app 2.30.1 | Independent zero-dependency FuseCountdown dates and durations. Strict ISO inputs, local calendar days across DST, elapsed seconds, signed duration fields and isolated Date ownership. Current/app controls in three time zones, Node/Bun, TS7 and exact archives pass. Full formatting/locales, calendar months/years and plugins are outside caller scope. [Measurements](packages/vmoment/bench/results/README.md). Built; release/adoption pending. |
| [vperfect-scrollbar](packages/vperfect-scrollbar) | perfect-scrollbar 1.5.6 | Independent zero-dependency desktop rails/thumbs for FuseScrollbars. Native positions, wheel/keyboard/rail/drag input, bounded fractional geometry, automatic content/direction updates, accessible scrollbar values and owner-document teardown. Node/Bun, real Chrome input, StrictMode, TS7 and exact archives pass. Touch inertia and legacy/custom rail geometry are outside the actual caller scope. [Measurements](packages/vperfect-scrollbar/bench/results/README.md) are fixed-layout jsdom CPU work, not browser frame rate. [Published and verified](scripts/release-verification/2026-12-19.json). |
| [vnotistack](packages/vnotistack) | notistack 3.0.2 | Independent notification queue and React provider for real authentication, calendar, board and settings callers. Bounded FIFO overflow, persistence, duplicate keys, composed pause reasons, provider restoration, owner-document portals and cleanup. React 19.3.1 mobile/desktop and StrictMode checks, Node/Bun tests, TS7 and exact archives. Reuses three VPM foundations; custom transition adapters and pixel-identical icons are outside scope. [Measurements](packages/vnotistack/bench/results/README.md). Built; release/adoption pending. |
| [vgoober](packages/vgoober) | goober 2.1.19; app 2.1.18 | Independent zero-dependency object CSS for all 20 unchanged Notistack 3.0.2 definitions. Target isolation, owner-document nonces, bounded compilation cache, stylesheet recovery and explicit invalid-input rejection. 240 current/app CSS comparisons, React 19.3.1 Chrome notifications across variants/anchors/densities/widths, TS7 and exact archives. Different generated classes; general styled/template framework outside scope. [Measurements](packages/vgoober/bench/results/README.md). Built for the documented caller; release/adoption pending. |
| [vmotion](packages/vmotion) | `motion` 14.7.0; app Framer Motion 12.36.0 | Independent React application subset over VPM Motion DOM: native/custom roots, entrances, inherited variants/stagger, notification controls, Material composition, stable refs, hydration and reduced motion. Thirteen Node/Bun tests and 46 Chrome scenarios. **Released as motion-14.7.0; app adoption pending.** Public three-package closure verified with fresh/frozen npm+Bun installs, strict TS7 and app Material 7.2.0. Gestures, layout and presence remain outside this subset. [Scope](packages/vmotion/README.md), [release SSR measurements](packages/vmotion/bench/release.md), [installation](docs/INSTALLATION.md#motion). |
| [vmotion-dom](packages/vmotion-dom) | `motion-dom` 14.7.0; app control 12.36.0 | Independent selector/scoped DOM animation wrapper, neutral keyframes/filter defaults, color/complex mixers, automatic interpolation, grouped controls and target/transitionEnd APIs, element animations, renderer ownership transfer, custom resolver adapters and reads/keyframe resolution, numeric transitions, DOM effects, tween/spring playback, mapping, MotionValue lifecycle and frame scheduling. Composes transforms, batches writes and preserves binding ownership; supports iframe elements directly. | 289 tests per runtime; grid easing keeps the outer scale during reentrant size changes and exceptions. 3,051 stable random rank/easing comparisons ([setup and sampling](packages/vmotion-dom/bench/random/README.md)); 8,127 grid-distance/easing comparisons ([setup and sampling measurements](packages/vmotion-dom/bench/grid/README.md)); 12 custom/object completion snapshots; 1,200 string/object samples; 488 custom-effect comparisons; 2,688 selector, 174 neutral and 2,538 mixer comparisons; 219 grouped-control and 36 target-completion comparisons; 440 renderer-adapter, 712 renderer-handoff and 300 element/value animation comparisons; 1,872 single-animation and 2,551 read/resolver comparisons; 40,096 transition, 1,215 DOM effect, 16,728 numeric, 25,084 tween and 128,741 spring comparisons plus lifecycle/scheduler checks. Chrome CSS/SVG/calendar springs/iframes, TS7 and exact local archives. [Custom completion](packages/vmotion-dom/bench/effect-end/README.md), [Strings and objects](packages/vmotion-dom/bench/subjects/README.md), [Custom effects](packages/vmotion-dom/bench/custom-effects/README.md), [Groups and targets](packages/vmotion-dom/bench/groups/README.md), [Renderer adapters](packages/vmotion-dom/bench/renderer/README.md), [Renderer handoff](packages/vmotion-dom/bench/handoff/README.md), [Element setup](packages/vmotion-dom/bench/elements/README.md), [setup before/after](packages/vmotion-dom/bench/elements-previous/README.md), [Single values](packages/vmotion-dom/bench/single/README.md), [reads/resolution](packages/vmotion-dom/bench/reads/README.md), [Transitions](packages/vmotion-dom/bench/transitions/README.md), [DOM effects](packages/vmotion-dom/bench/effects/README.md), [numeric](packages/vmotion-dom/bench/results/README.md), [value/frame](packages/vmotion-dom/bench/values/README.md), [tween](packages/vmotion-dom/bench/playback/README.md) and [spring measurements](packages/vmotion-dom/bench/spring/README.md). **Custom-effect completion, single strings, default/custom objects, selector wrapper, neutral keyframes, filter defaults, mixers and renderer targets built; partial:** full renderer, inertia and sequence timelines are pending; not ready for app replacement. |
| [vmotion-utils](packages/vmotion-utils) | `motion-utils` 14.7.0; app control 12.36.0 | Independent utility foundation below actual contest/calendar animations. Fixes skipped subscribers, stale disposers and repeated undefined memo initialization; validates curve configuration. Zero runtime dependencies. | 27,584 current/app checks, analytical curves, unchanged Motion14/12 callers on Node/Bun/React19.3.1/Chrome, TS7 and exact archives. [Measurements](packages/vmotion-utils/bench/results/README.md): Bun construction/notification use 38.7%/33.7% less time than the prior VPM implementation; strict validation and subscription fixes retained. Small notification overhead and Node dispatch tradeoff disclosed. Built; release/adoption pending. |
| [vdiff](packages/vdiff) | `diff` 9.0.0 and app 8.0.3 | Independent word and line comparisons for Problem Admin and Napkin history. Preserves blank rows, original line endings and source line counts. Zero dependencies. [Checks](scripts/diff-conformance/README.md) include 4,096 generated line pairs, the site typecheck and five section-history tests. [Measurements](packages/vdiff/bench/results/README.md) cover both APIs. |
| [vky](packages/vky) | ky 2.2.0; app 1.8.1 | Independent native-Fetch client for shared API requests, JSON mutations, validation errors, retries and cancellation. Root uses current hooks/URL/error-data contracts; explicit legacy entry preserves existing callers. No runtime dependencies, as with upstream. Node24/Bun/Chrome, 160 policy/query combinations, actual HTTP, strict TS7 and isolated npm/Bun archives verified. Progress/schema/forced-retry APIs excluded; not yet released or adopted. Bun measurements now match CI1.4.4; the earlier1.4.0 stream overhead is historical. Shared attempt/body cancellation reduces redundant controllers and propagates body timeouts to transport. [Measurements](packages/vky/bench/results/README.md). |
| [vmaterial-react-table](packages/vmaterial-react-table) | material-react-table 3.2.1 | Independent MUI widget and custom toolbar exports for flat resource/contest tables. Sorting, search/filter modes, facets, grouping, selection/actions, pagination, column visibility/order/pinning and MUI customization are caller-verified. Six-package VPM closure; no upstream MRT/Table/Virtual runtime. React 19.3.1 exact archives, strict types, SSR and Chrome controls checked. Markup differs; nested trees, editing, resizing and virtualization are excluded. Published in material-react-table-3.2.1-r3 with resolved pagination defaults and collapsed-group header selection/clearing; application adoption is separate. [Measurements](packages/vmaterial-react-table/bench/results/README.md). |
| [vtanstack-react-table](packages/vtanstack-react-table) | @tanstack/react-table 9.3.1; app 8.20.6 | Independent React 19 hooks, selected state, subscriptions and renderers over VPM Table/Store. Committed callbacks survive suspended renders; unmounted tables stop application callbacks; removed controls return state ownership. Partial controlled pagination inherits missing defaults. Unchanged MRT interactions and 37 resource/contest caller snapshots cover sorting, filter menus, facets, paging, selection and grouping; React 19.3.1, strict types and exact npm/Bun archives verified. Advanced hook registries and workers excluded. Published in table-9.3.1; application adoption is separate. [Measurements](packages/vtanstack-react-table/bench/results/README.md). |
| [vtanstack-table-core](packages/vtanstack-table-core) | @tanstack/table-core 9.3.1; app 8.20.5 | Independent flat-data table pipeline using VPM Store: filtering, sorting, facets, grouping/aggregation, expansion, pagination, selection, visibility/order/pinning and static sizing. Current and app controls, unchanged MRT browser caller and exact archives verified. Equivalent MRT column/callback wrappers preserve pages; actual data changes reset them. Grouped custom comparators read original records even when aggregate values are absent. Collapsed-group page selection/clearing includes descendants and preserves other pages. Duplicate IDs reject explicitly; prototype-like IDs stay selectable. Nested source rows/headers and interactive resizing are excluded. Cached model reads beat app8 on Node/Bun; Bun sorting beats app8, while Node sorting remains slower than current9. Filtering is inconclusive in the post-fix recording; no general speedup is claimed. Distributed through Table and Material React Table releases; adoption is separate. |
| [vtanstack-store](packages/vtanstack-store) | @tanstack/store 0.11.2; current Table 9.3.1 consumer | Independent writable/computed/async atoms, batching, subscriptions, stores/actions and shallow comparison; zero dependencies. Dynamic graph ownership, recoverable observer errors and complete reentrant notifications. Current Table state flows and packed installs verified. Table sorting timing is unchanged; shallow comparison improves, while small notification workloads retain documented regressions. Prerequisite for the Table upgrade; not released or adopted. |
| [vtanstack-react-virtual](packages/vtanstack-react-virtual) | @tanstack/react-virtual 3.14.26; app control 3.11.2 | Independent React 19 adapter over VPM core; committed callbacks, safe setup notifications and owned cleanup. Exact npm/Bun archives, React 19.1/19.2, SSR, hydration and unchanged MRT hooks verified. React-rendered single-lane tables only; direct-DOM mode excluded. Controlled SSR benchmarks improve larger full-stack cases; adapter-only differences are unestablished. Not released or adopted. |
| [vtanstack-virtual-core](packages/vtanstack-virtual-core) | @tanstack/virtual-core 3.19.11; app control 3.11.2 | Independent single-lane table geometry, dynamic measurement and scrolling; typed buffers, lazy visible objects, frozen options and owned observer/frame cleanup. Exact archives and unchanged MRT row/column hooks verified in Chrome. Masonry, end-anchored feeds and iOS momentum correction excluded; not released or adopted. |
| [vtanstack-match-sorter-utils](packages/vtanstack-match-sorter-utils) | @tanstack/match-sorter-utils 9.2.6; app control 8.19.4 | Independent fuzzy ranking for Material React Table; no runtime dependencies, frozen options, canonical Latin accents and correct fractional score types. Exact archives and unchanged caller contracts verified; not yet published or adopted. |
| [vreact-transition-group](packages/vreact-transition-group) | react-transition-group 4.4.5 (current and app) | Independent explicit-ref Transition, CSSTransition and TransitionGroup for MUI navigation, transitions, picker animation and ripples. Zero runtime dependencies beyond React; native class operations, cancelled fallback timers and tracked-class cleanup. Node24/Bun, React19.1/19.2 Chrome, TS7, actual MUI and exact archives checked. Legacy implicit refs and unused Switch/ReplaceTransition excluded. [Consumer release](docs/INSTALLATION.md#react-transitions-for-mui); adoption separate. [Measurements](packages/vreact-transition-group/bench/results/README.md). |
| [vcssjanus](packages/vcssjanus) | cssjanus 2.3.1; app 2.3.0 | Independent CSS direction converter; preserves quoted content/custom properties and nested ignore rules, reflects every background/shadow layer without altering image sizing. Unchanged RTL theme caller and Chrome computed styles verified. [Measurements](packages/vcssjanus/bench/results/README.md). |
| [vreact-swipeable](packages/vreact-swipeable) | react-swipeable 7.0.2 (current and app pin) | Independent React 19 gesture hook; cancelled/stale gestures cannot finish, mouse listeners use the target document and clean up, callback mutation cannot corrupt state. Configurator/messenger contracts and native Chrome scrolling verified; adoption separate. [Measurements](packages/vreact-swipeable/bench/results/README.md). |
| [vhighlight-words](packages/vhighlight-words) | highlight-words 2.0.0 (current and app pin) | Independent zero-dependency table highlighting with stable React keys, correct adjacent matches and capture-safe regex ranges. Actual Material React Table cell verified on Node/Bun/Chrome; adoption separate. [Measurements](packages/vhighlight-words/bench/results/README.md). |
| [vreact-themeable](packages/vreact-themeable) | react-themeable 1.1.0 (current and app pin) | Independent class/style/decorator composition with zero dependencies. Preserves key and assignment semantics while retaining prototype keys as own data. Actual autosuggest renders, both app theme maps, Node/Bun/Chrome/types/archives verified; adoption separate. [Measurements](packages/vreact-themeable/bench/results/README.md). |
| [vsection-iterator](packages/vsection-iterator) | section-iterator 2.0.0 (current and app pin) | Independent flat/grouped navigation, detached count snapshots, explicit validation, and occupied-section indexing. Zero dependencies. 21 upstream tests, 435,099 differential calls, actual autosuggest key handling and trusted Chrome controls verified. App adoption separate. [Measurements](packages/vsection-iterator/bench/results/README.md). |
| [vautosuggest-highlight](packages/vautosuggest-highlight) | autosuggest-highlight 3.3.4 (current and app pin) | Independent match/parse with zero runtime dependencies; native Latin accent folding, correct UTF-16 offsets for emoji and decomposed accents, validated parse ranges. Navigation-search pipeline and all options verified; application adoption separate. 36 unchanged upstream tests, 6,000 differential cases, 3,000 Unicode cases, Node/Bun exact archives, CJS/ESM, TS7 and browser bundle checks. [Isolated measurements](packages/vautosuggest-highlight/bench/results/README.md). |
| [vw3c-keyname](packages/vw3c-keyname) | w3c-keyname 2.2.8 | Independent keyboard names and fallback tables with zero dependencies, a single key getter read and no inherited table keys. 430,080 differential inputs, real ProseMirror keymap dispatch and native Chrome/Tiptap keyboard events verified. The independent shortcut caller is now vprosemirror-keymap; app adoption remains separate. [Measurements](packages/vw3c-keyname/bench/results/README.md). |
| [vprosemirror-dropcursor](packages/vprosemirror-dropcursor) | prosemirror-dropcursor 1.8.4 | Position inline and block drop indicators in the editor’s document. Release drag listeners and pending timers on teardown. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vprosemirror-dropcursor/bench/results) |
| [vprosemirror-gapcursor](packages/vprosemirror-gapcursor) | prosemirror-gapcursor 1.4.1 | Navigate gaps around rules, images and nested blocks. Keep selections and history bookmarks valid after edits. | [Editor checks](scripts/tiptap-marks-conformance) · [Measurements](packages/vprosemirror-gapcursor/bench/results) |
| [vprosemirror-keymap](packages/vprosemirror-keymap) | prosemirror-keymap 1.2.3 | Independent compiled key/modifier dispatch on VPM keyname and state. Own bindings only, current shortcut/fallback precedence and Windows AltGraph semantics. 18,144 differential cases, real plugin/state operations, native current/app/VPM Tiptap keyboard events and packed consumers verified; the one stale upstream Shift-only assertion is reported explicitly. [Measurements](packages/vprosemirror-keymap/bench/results/README.md). |
| [vrope-sequence](packages/vrope-sequence) | rope-sequence 1.3.4 | Independent private AVL sequence with bounded leaf copies, detached input/output arrays, structural sharing and one-allocation flattening. Unchanged upstream tests, 6,000 differential edits, both current/app history callers and exact packed/browser consumers verified. Boundary validation and corrected declarations are documented. [Measurements](packages/vrope-sequence/bench/results/README.md). |
| [vprosemirror-history](packages/vprosemirror-history) | prosemirror-history 1.5.1 | Independent persistent undo events and shared position-map timeline, including map reclamation during partial undo/redo. All 28 unchanged upstream contracts, 4,000 differential edits, real Tiptap app/current callers and exact packed Chrome consumers verified. Correct depth-trimmed rebase behavior supersedes the app’s 1.5.0 bug; full collaborative network sessions remain unverified. [Measurements](packages/vprosemirror-history/bench/results/README.md). |
| [vprosemirror-schema-list](packages/vprosemirror-schema-list) | prosemirror-schema-list 1.6.0 | Independent list schemas and wrap/split/lift/sink commands; mixed item types and accurate lift queries. All 38 current upstream tests, 6,000 scoped differential edits, actual Tiptap task/list callers and exact packed Chrome consumers checked. Cross-list text replacement now preserves nesting and matches document/cursor/undo; source and archive gates include the regression. Empty-paragraph boundary deletion now matches document/cursor/undo across 96 variants. Nested suffix/cursor behavior is checked across 192 deletion and 256 repeated-text replacement variants. Two-list structural joining is also checked in 256 variants. The saved deep boundary deletion and 64 variants now preserve ancestry, cursor and undo; arbitrary mixed editing remains outside the verified corpus. Depth preflight and immutable filler reuse reduce the deep path to 7.3 μs on Node and 8.1 μs on Bun; 31%/94% overhead remains. [Measurements](packages/vprosemirror-schema-list/bench/results/README.md). |
| [vprosemirror-view](packages/vprosemirror-view) | prosemirror-view 1.42.9 / app 1.41.6 | **Internal partial milestones:** independent Decoration/DecorationSet model and read-only DOM renderer. Fourteen structural and 120 update snapshots match current/app controls in native Chrome, with retained identity/focus and an explicit disabled-task-control policy. Retained-record DOM/document lookups match every offset in 21 fixtures and 24 updates, including widgets and UTF-16 boundaries. Fresh caret geometry passes 19 Chrome scenarios, including scroll/reflow and iframe coordinates. Both unchanged 47-test suites, 2,000 supplied-mapping cases and the actual documentation-editor Selection contract checked. Private, no root export or EditorView, release or adoption. Immutable child-boundary indexing and branch-local removal reduce bulk costs; creation is faster on Node and removal on both runtimes. Mapping remains about 9× upstream. Hit testing/input work remains; the saved transform deep-deletion case is repaired. [Decoration measurements](packages/vprosemirror-view/bench/results/README.md); [read-only workload measurements](packages/vprosemirror-view/bench/results/readonly.md). |
| [vlx](packages/vlx) | VentiLaTeX (pronounced “Vee Ell Ex”); KaTeX 0.19.1 / MathJax 4.1.3 controls | Independent TeX/layout and problem SVG/PNG pages with prose, figures and choice grids. 53 synthetic cases; 28 unchanged app picture tests. All 99,635 audited expressions render after verified source repairs, preserving the original 99,184 KaTeX-accepted baseline. Formula-only input requires bare TeX. React creates native SVG/MathML elements from the shared layout, with no HTML insertion on initial mounts or updates. 114 inline/display cases preserve r6 geometry and DOM/SSR structure; Chrome verifies Trusted Types without an HTML policy. Glyph loading stays deferred, preloaded rendering is immediate, and parent updates preserve nodes, focus and scroll. Provider defaults, shared document CSS, and zero style reads for fitting/hidden math. Shared font outlines use 823 KB. Chrome theme/zoom/reflow, structured MathML, keyboard scrolling and selected-TeX copy checks pass. VentiMath main `9e68efc4` uses 0.3.4 and vresvg for both image callers, removing native resvg. Actual screen-reader/other-browser acceptance and deployed-version verification remain separate. Release 0.2.0 adds document-scoped equation/align/gather numbering, forward/back links, custom tags and suppression, with stable scoped IDs and per-formula diagnostics. Node/Bun, packed React/TS7 and Chrome keyboard/link checks pass. [Equation benchmarks](packages/vlx/bench/equation-results/README.md) compare prior VLX paths and MathJax document rendering. Release 0.2.1 corrects indexed-root degrees, standalone paragraph fraction sizing, bold choice labels and break-only paragraph spacing. Release 0.2.2 fixes the 28 Unicode glyph failures; with four separately verified statement-only source repairs, all 20,835 saved problems render with placeholder figures. This is not full visual acceptance. The new outlines add 38 KB. Release 0.2.3 typesets the corpus's 83 itemize/enumerate statements with hanging list indentation/custom labels and fixes apostrophes/closing quotes after inline math. [Prose benchmarks](packages/vlx/bench/prose-results/README.md) compare ordinary existing paths against 0.2.2. No-exception corpus coverage is not presentation equivalence. [Unicode benchmarks](packages/vlx/bench/unicode-results/README.md) check existing hot paths. [Picture benchmarks](packages/vlx/bench/picture-results/README.md) compare 0.2.0. React 19.3 source/archive and Chrome checks pass. VLX 0.3.2 copies partial selections as structured TeX: selecting n⁶ from n^6−1 yields `$n^6$`, and selected fractions retain numerator/denominator structure. Whole expressions retain exact source; mixed prose is preserved. SVG/PNG geometry and MathML remain unchanged. [Selection cost](packages/vlx/bench/results/selection-tex/README.md) records the extra web structure against 0.3.1; physical touch selection remains unverified. Version 0.3.6 merges vertex boundaries once per path, uses smaller intersection records and bypasses font caches for unique pen paths; repeated-request memory and exact work-limit boundaries are checked. Version 0.3.5 adds an owned portable scan converter, coherent edge sorting, bounded path caches and faster lossless PNG filtering/compression; decoded pixels and limits are unchanged. [Cold-call and peak-memory measurements](packages/vresvg/bench/README.md) retain the native comparison. Version 0.3.4 bounds live-path geometry separately from cumulative raster work: 26,000-character and exact 8,192-item pages retain reference pixels. [App adoption and remaining performance gaps](docs/ADOPTION.md#vlx-032-application-verification). |
| [vradix-react-use-is-hydrated](packages/vradix-react-use-is-hydrated) | `@radix-ui/react-use-is-hydrated` 0.1.3 | React 19 server/client snapshots without legacy global state; shared callbacks, zero dependencies. Independent roots, unchanged Roving Focus hydration and clean native Chrome archives; [measurements](packages/vradix-react-use-is-hydrated/bench/results/README.md). |
| [vradix-react-menu](packages/vradix-react-menu) | `@radix-ui/react-menu` 2.2.1 | Independent menu composition using VPM foundations; identity-based typeahead, owned focus/hover timers, iframe ownership, nested pointer grace and unchanged Dropdown Menu controls. [Measurements](packages/vradix-react-menu/bench/results/README.md). |
| [vradix-react-dropdown-menu](packages/vradix-react-dropdown-menu) | `@radix-ui/react-dropdown-menu` 2.2.1 | Independent controlled/uncontrolled dropdown wrapper over VPM Menu, scoped composition, accessible triggers and CSS aliases; IME confirmation does not open menus, iframe keyboard entry reaches the first item. [Measurements](packages/vradix-react-dropdown-menu/bench/results/README.md). |
| [vradix-react-dismissable-layer](packages/vradix-react-dismissable-layer) | `@radix-ui/react-dismissable-layer` 1.2.1 | Document-owned outside interactions, modal ordering and Escape; event-scoped inside tracking, live branches, canceled gestures and owned click timers. Paired Chrome/Menu controls, four-package archives and [measurements](packages/vradix-react-dismissable-layer/bench/results/README.md). |
| [vradix-react-focus-scope](packages/vradix-react-focus-scope) | `@radix-ui/react-focus-scope` 1.3.1 | Document-owned focus containment, logical nesting, cancellable key handlers and deferred restoration that yields to newer focus. VPM Tabbable eligibility and counted branches; native Tab/iframe/shadow/Menu controls and [measurements](packages/vradix-react-focus-scope/bench/results/README.md). |
| [vradix-react-portal](packages/vradix-react-portal) | `@radix-ui/react-portal` 1.2.0 | Independent portal composition with root-local hydration, immediate fresh-client placement and safe explicit-container SSR. VPM-only closure, native shadow/iframe/container checks and unchanged Dropdown Menu; [measurements](packages/vradix-react-portal/bench/results/README.md). |
| [vradix-react-presence](packages/vradix-react-presence) | `@radix-ui/react-presence` 1.1.11 | Independent exit retention with native animation ownership, all finite exits completing, exact-name event fallback and React 19 ref cleanup. Unchanged Dropdown Menu, real Chrome and two-package archive checks; [measurements](packages/vradix-react-presence/bench/results/README.md). |
| [vradix-react-roving-focus](packages/vradix-react-roving-focus) | `@radix-ui/react-roving-focus` 1.2.1 | Owned delayed navigation, current-item reads, iframe focus, replaced-root entry listeners and nonfocusable tab-stop fixes. Full VPM closure; unchanged Dropdown Menu and native keyboard checks; [measurements](packages/vradix-react-roving-focus/bench/results/README.md). |
| [vhello-pangea-dnd](packages/vhello-pangea-dnd) | `@hello-pangea/dnd` 18.0.1 | Independent Scrumboard column/card drag-and-drop with zero runtime dependencies, native mouse/touch/keyboard checks, CSS-gap preview and owned sensor cleanup. App scope and animation differences are explicit; [measurements](packages/vhello-pangea-dnd/bench/results/README.md). |
| [vradix-react-collection](packages/vradix-react-collection) | `@radix-ui/react-collection` 1.2.0, stable API | Independent item registration and linear DOM-order reads; committed metadata, root ownership and cleanup. Current Menu/Roving Focus keyboard callers, React 19.1/19.2, five-package clean installs and [isolated measurements](packages/vradix-react-collection/bench/results/README.md). Experimental dictionary API excluded. |
| [vradix-react-popper](packages/vradix-react-popper) | `@radix-ui/react-popper` 1.4.0 | Independent positioning on eight active VPM dependencies; anchor cleanup, live update-strategy changes, unchanged-size CSS bailout and refreshed stacking order. Native Chrome compares 52 positions plus current Dropdown Menu/Popover callers; 13-package clean installs and [isolated timings](packages/vradix-react-popper/bench/results/README.md). |
| [vradix-react-arrow](packages/vradix-react-arrow) | `@radix-ui/react-arrow` 1.1.17 | Independent SVG Arrow/Root with shared immutable triangle geometry and VPM primitive/Slot/ref composition. React 19.1/19.2, unchanged Popper four-side/RTL browser controls, hydration and clean archives; [isolated timings](packages/vradix-react-arrow/bench/results/README.md). |
| [vradix-react-use-size](packages/vradix-react-use-size) | `@radix-ui/react-use-size` 1.1.5 | Independent committed border-box hook; unchanged-size bailout, target ownership, iframe observation, coalesced frames and physical dimensions. Real Popper 1.4.0 caller, React 19.1/19.2, native Chrome and clean archives; [isolated timings](packages/vradix-react-use-size/bench/results/README.md). |
| [vradix-rect](packages/vradix-rect) | `@radix-ui/rect` 1.1.3 | Independent shared-frame observer; fixes final-callback RAF leak, subscription cleanup, mutable measurements and exception recovery. Unchanged useRect caller, Node/Bun controls and archive/type checks; [isolated timings](packages/vradix-rect/bench/results/README.md). |
| [vradix-react-id](packages/vradix-react-id) | @radix-ui/react-id 1.1.4 | Native React 19 IDs with Radix prefix and override semantics; removes redundant state, layout effects and legacy counter. SSR/hydration and current Dropdown Menu ARIA links verified on React 19.1/19.2. |
| [vradix-react-use-effect-event](packages/vradix-react-use-effect-event) | @radix-ui/react-use-effect-event 0.0.5 | React 19.1 commit-safe retained callbacks with one ref; direct native delegation on React 19.2. Drops the layout-effect dependency and separate memo hook. Actual reducer and current Dropdown Menu controls on both React versions. |
| [vradix-react-focus-guards](packages/vradix-react-focus-guards) | @radix-ui/react-focus-guards 1.2.0 | Independent shared focus guards for React 19; per-body ownership prevents a second document stealing the first pair. StrictMode, SSR and unchanged current Menu caller verified; React is the only peer. |
| [vradix-react-use-layout-effect](packages/vradix-react-use-layout-effect) | @radix-ui/react-use-layout-effect 1.1.4 | Independent module-load browser hook/server no-op; React 19, no extra dependencies. Unchanged callback-ref caller and clean archives checked; no measured speed claim. |
| [vradix-react-primitive](packages/vradix-react-primitive) | @radix-ui/react-primitive 2.2.0 | Independent DOM components using VPM Slot; lazy per-tag wrappers, fewer initialization copies, deferred ReactDOM dispatch import. Unchanged Toggle caller verified. |
| [vradix-react-slot](packages/vradix-react-slot) | @radix-ui/react-slot 1.5.0 | Independent React 19 slots with VPM refs; direct-child fast path, explicit ambiguous-target and cyclic-child errors; unchanged Radix Primitive callers verified. |
| [vradix-react-compose-refs](packages/vradix-react-compose-refs) | @radix-ui/react-compose-refs 1.1.5 | Independent React 19 ref composition; lazy cleanup storage, complete once-only teardown after errors, stable hook identity. Unchanged current/app Slot callers verified. |
| [vradix-primitive](packages/vradix-primitive) | @radix-ui/primitive 1.2.0 | Independent event/DOM helpers, correct secondary Document ownership, DOM-only timer types and conditional exports. Original 1.1.3 callers retained as controls. |
| [vuse-callback-ref](packages/vuse-callback-ref) | use-callback-ref 1.3.3 | Independent React 19 observable/merged/transformed refs, no tslib; preserved falsy defaults, owned membership snapshots and complete merged assignments after callback errors. Original tests, scroll-lock UI ref wiring and packed consumers verified. |
| [vredux](packages/vredux) | redux 5.0.1 | Independent store, cached reentrant listener snapshots and middleware composition; own prototype-named reducer/action keys. All 78 public-API tests, DND store caller and packed consumers verified. |
| [vcss-box-model](packages/vcss-box-model) | css-box-model 1.2.1 | Independent CSS box geometry, isolated default spacing, owning-window style lookup and direct rectangle construction. All original tests, DND caller paths and packed consumers verified. |
| [vtiny-invariant](packages/vtiny-invariant) | tiny-invariant 1.3.3 | Independent assertion with lazy diagnostics, production function selection, CJS/ESM exports and strict type narrowing. Original runtime tests, css-box-model caller and packed consumers verified. |
| [vraf-schd](packages/vraf-schd) | raf-schd 4.0.3 | Independent frame scheduler; releases argument references on cancel/run, rejects stale deliveries and recovers from a failed frame request. Original suite, actual DND scroll caller and packed consumers verified. |
| [vshallow-equal](packages/vshallow-equal) | shallow-equal 3.1.0; app 1.2.1 entry points retained | Independent zero-dependency array/object comparisons; checks own keys before reading values and rejects false equality for distinct scalars. All 31 original tests, real Autosuggest lifecycle/SSR and packed consumers pass. |
| [vuse-sync-external-store](packages/vuse-sync-external-store) | use-sync-external-store 1.7.0; app 1.6.0 also checked | React 19 native subscriptions with an independent selector cache; zero runtime dependencies, stable equal selections, concurrent-render isolation and hydration. React Redux caller and packed consumers pass; React 16–18 support is excluded. |
| [vmemoize-one](packages/vmemoize-one) | memoize-one 6.0.0 | Independent single-entry cache; reliable clear during evaluation/comparison, correctly paired reentrant results; zero dependencies. All 78 original tests and actual react-window 1.8.11 callers pass. |
| [vreact-fast-compare](packages/vreact-fast-compare) | react-fast-compare 3.2.2 | Independent React-aware equality; terminating DataView comparisons, meaningful ArrayBuffer bytes, deep/cyclic traversal and preserved application exceptions. |
| [vfloating-ui-react](packages/vfloating-ui-react) | @floating-ui/react 0.27.20 | Independent app-used popover, menu and tooltip interactions on VPM positioning/tabbable; complete ref cleanup and restoration of existing accessibility attributes. Explicit public subset. |
| [vfloating-ui-react-dom](packages/vfloating-ui-react-dom) | @floating-ui/react-dom 2.1.9 | Independent React 19 positioning hook; stale-measurement protection, retained-element reopening and cycle-safe middleware comparison. |
| [vfloating-ui-dom](packages/vfloating-ui-dom) | @floating-ui/dom 1.8.0 | Independent browser geometry and lifecycle updates; owned subscriptions, complete cleanup, inherited platform overrides and real-browser conformance. |
| [vfloating-ui-core](packages/vfloating-ui-core) | @floating-ui/core 1.8.0 | Independent positioning and all middleware on VPM utils; stable async execution plans, inherited platform support, safe data keys and bounded inline geometry, verified with actual DOM callers. |
| [vfloating-ui-utils](packages/vfloating-ui-utils) | @floating-ui/utils 0.2.12 | Independent zero-dependency placement and DOM helpers; owned fallback arrays, iterative ancestry and browser-tested Floating UI core/dom callers. |
| [vreact-is](packages/vreact-is) | react-is 19.3.1 | Independent zero-dependency React classification; single discriminator reads, direct predicates, browser ESM and verified React 19.1/MUI callers. |
| [vclsx](packages/vclsx) | clsx 2.1.1 | Independent zero-dependency class names; own dictionary fields, stack-safe deep arrays, explicit cycle errors and shared CJS/ESM identities. |
| [vemotion-babel-plugin](packages/vemotion-babel-plugin) | @emotion/babel-plugin 11.13.5 | Minifies with vstylis (the original's stylis 4.2.0 turned `border: 1px /* thin */ solid red` into `border:1pxsolid red`), its own source maps and imports, no macros: 3 dependencies instead of 11, all VPM; otherwise the original's output, target class names included. |
| [vemotion-styled](packages/vemotion-styled) | @emotion/styled 11.14.1 | Reads the theme context on every render (the original's conditional read changed the order of hooks when a `theme` prop came and went), forwards current HTML attributes through vemotion-is-prop-valid, and has no macro entry: 4 direct dependencies, all VPM. |
| [vemotion-react](packages/vemotion-react) | @emotion/react 11.14.0 | Redesigned cache/theme ownership and rendering, document-scoped Global lifecycle, and iterative class-name traversal. Without the macro entry and its runtime dependency on the Babel plugin (with babel-plugin-macros, cosmiconfig and @babel/runtime) and hoist-non-react-statics: 4 direct dependencies, all VPM; JSX types on `React.JSX`, checked with React 18.3 and 19 types. |
| [vemotion-cache](packages/vemotion-cache) | @emotion/cache 11.14.0 | Redesigned cache/compiler/hydration: per-insertion destinations, container-document hydration, full-CSS compilation keys, bounded storage and custom-plugin isolation. On vstylis (stylis 4.4.0); Emotion's prefixer by property name (the original's copy of stylis 4.0.13's invented `-webkit-box-flex-wrap` and others), a valid `-ms-flex-item-align`, and `-ms-flex-pack` kept for `space-between`; otherwise identical CSS over 10,000 generated styles, VentiMath's RTL configuration included. |
| [vemotion-is-prop-valid](packages/vemotion-is-prop-valid) | @emotion/is-prop-valid 1.4.0 | Forwards 17 current HTML and SVG attributes the original rejected (`command`, `commandFor`, `closedBy`, `part`, `shadowRootMode`, `imageSrcSet`, `noModule`, `precedence`...), which styled elements dropped. |
| [vemotion-use-insertion-effect-with-fallbacks](packages/vemotion-use-insertion-effect-with-fallbacks) | @emotion/use-insertion-effect-with-fallbacks 1.2.0 | The same behavior, written for VPM. |
| [vemotion-serialize](packages/vemotion-serialize) | @emotion/serialize 1.3.3 | Unitless properties written in kebab-case (`'font-weight': 600`) no longer get `px`, numeric fallback lists stay declarations (the original wrote `width{100;50%;}`), custom properties detected by `--`, and each call keeps its own state; otherwise identical output over 20,000 generated inputs. |
| [vemotion-sheet](packages/vemotion-sheet) | @emotion/sheet 1.4.0 | The same behavior and public fields (MUI subclasses it), written for VPM; elements created by the container's document. |
| [vemotion-utils](packages/vemotion-utils) | @emotion/utils 1.4.2 | Declares the sheet package its types import (@emotion/utils does not, so its declarations fail to compile when installed alone); otherwise the same behavior, written for VPM. |
| [vemotion-hash](packages/vemotion-hash) | @emotion/hash 0.9.2 | Hashes UTF-8 bytes: the original kept each code unit's low byte, so styles differing by characters such as 中 and 伭 shared a class name and rendered alike; identical hashes for ASCII. |
| [vemotion-memoize](packages/vemotion-memoize) | @emotion/memoize 0.9.0 | Caches `undefined` results too. |
| [vemotion-unitless](packages/vemotion-unitless) | @emotion/unitless 0.10.0 | Adds `gridArea` and `lineClamp`, which were serialized with `px`. |
| [vemotion-weak-memoize](packages/vemotion-weak-memoize) | @emotion/weak-memoize 0.4.0 | The same behavior, written for VPM. |
| [vstylis](packages/vstylis) | stylis 4.4.0 | Vendor prefixes chosen by property name (stylis's hash gave more than 50 unprefixed properties, `flex-wrap` and `grid-gap` among them, invented declarations), IE grid spans on the right axis, `mask-composite: subtract` converted, bundled declarations; otherwise identical trees and output, and all 113 upstream tests pass. |
| [vtanstack-query-core](packages/vtanstack-query-core) | @tanstack/query-core 5.105.3, scoped APIs | Independent cache, request and mutation lifecycle; bounded long timers and DOM-independent declarations. The former upstream build is removed. |
| [vtanstack-react-query](packages/vtanstack-react-query) | @tanstack/react-query 5.105.3, scoped APIs | Independently written provider, query and mutation hooks on the VPM core; mounted application comparisons. |
| [vfullcalendar-react](packages/vfullcalendar-react) | @fullcalendar/react 7.1.3 | Independent app-used month/week/day renderer, event model, styles and declarations; two VPM dependencies; preserved allDay/timezone/feed fixes; 84% smaller gzipped app-shaped JS entry with narrower supported scope. Release r5 retains the hour-label, exact-instant and drag fixes; repeated-hour events stay visible and timed default hours/minutes use elapsed time. Rendered-node, trusted-click and midnight-boundary comparisons cover the DST corrections. |
| [vfullcalendar-core](packages/vfullcalendar-core) | @fullcalendar/core 7.1.3 | No dependencies (two unused peers removed); JSON feed parameters kept for `#fragment` URLs, declarations that compile without DOM types, and no console output on import; otherwise identical requests and results. |
| [vfull-ui-headless-calendar](packages/vfull-ui-headless-calendar) | @full-ui/headless-calendar 7.1.3 | Named time zones read through `Intl` instead of `temporal-polyfill` (one 41 KiB module instead of 20 and 411 KiB), correct where the polyfill misses paired offset changes such as Casablanca's Ramadan hours; years 0-99, offsets never printed as ":60", and local-time milliseconds kept. Named-zone conversions take 66-84% less time than the polyfill on Node. |
| [vfirebase-functions](packages/vfirebase-functions) | firebase-functions 7.4.0 | Independent application runtime: HTTP/callable, logging, parameters/secrets, schedules, task queues, Firestore triggers and CLI discovery. Unused provider runtime removed; attributed declarations/generated protocol retained. Frozen input, CEL escaping, own-key safety and exact trace fixes; current app contracts and clean archives verified. Built, unreleased and unadopted. |
| [vfirebase-admin](packages/vfirebase-admin) | firebase-admin 14.5.0 | Independent application scope complete: app/credentials, Auth lifecycle and user listing, App Check verification/replay, Firestore/Storage facades and Messaging. Unused providers removed; 1,801 selected original tests plus wire/regression controls. Built, not adopted; the app already uses Admin 14 modular imports. See backend coverage for remaining payment/image work. |
| [vgoogle-cloud-firestore](packages/vgoogle-cloud-firestore) | @google-cloud/firestore 9.4.0 | Independent application runtime: values, queries/vectors, writes, transactions, bulk/recursive deletion and listeners. Copied SDK runtime removed; five VPM dependencies, owned types and persistent snapshots. Built, not adopted. |
| [vgoogle-cloud-firestore-api](packages/vgoogle-cloud-firestore-api) | @google-cloud/firestore-api 0.7.1 | One VPM transport stack, three modules at import, cached proto loading, nonmutating routing, no unhandled stub/close rejections, prompt closed-stream errors and status details decoded for every call shape; identical wire behavior. |
| [vfunctional-red-black-tree](packages/vfunctional-red-black-tree) | functional-red-black-tree 1.0.1 | Retained upstream-derived reference. Runtime dependency eliminated: Firestore owns its independently implemented persistent snapshot index. |
| [vfast-deep-equal](packages/vfast-deep-equal) | fast-deep-equal 3.1.3 | Byte-accurate Buffer/DataView/ArrayBuffer comparison, null-prototype records, guarded conversion hooks and fused traversals; actual Firestore binary false positives fixed. |
| [vgoogle-gax](packages/vgoogle-gax) | google-gax 6.14.0 | Independent Firestore application runtime: isolated settings/deadlines, retries, paging, stream cancellation/status, resource paths, native REST and descriptor caching. Nine VPM dependencies; administration/LRO compatibility remains attributed. |
| [vopentelemetry-api](packages/vopentelemetry-api) | @opentelemetry/api 1.10.0 | Isolated baggage records, validated trace-state updates, preserved overflow order and cached serialization; shared provider registry and native ESM retained. |
| [vgrpc-js](packages/vgrpc-js) | @grpc/grpc-js 1.14.7 | Independent app-used HTTP/2 client, TLS/authentication, metadata, framing, bounded retries and Channelz registry. Verified GAX/Firestore transactions, queries, writes and Watch recovery; one VPM dependency. Retained server/internal/experimental compatibility is separately attributed. |
| [vordered-map](packages/vordered-map) | @js-sdsl/ordered-map 4.4.2 | Retained upstream-derived reference with iterator/index fixes. No VPM runtime callers: gRPC Channelz now owns its independent numeric registry. |
| [vgrpc-proto-loader](packages/vgrpc-proto-loader) | @grpc/proto-loader 0.8.1 | Reused private descriptors and codecs, isolated public definitions, safe method-option keys and VPM protobuf/long/camel-case dependencies; real Google SDK runtime calls. |
| [vlodash.camelcase](packages/vlodash.camelcase) | lodash.camelcase 4.3.0 | Direct ASCII identifier conversion, lazy compatible Unicode handling, single object coercion and corrected zero BigInts/Symbol branding; actual gRPC and Google method aliases. |
| [vproto3-json-serializer](packages/vproto3-json-serializer) | proto3-json-serializer 4.1.0 | Correct byte slices and collections, signed durations, offset timestamps, FieldMasks and Any wrappers; validated scalars, safe output keys and verified Google fallback callers. |
| [vprotobufjs](packages/vprotobufjs) | protobuf.js 8.8.1 | Independent application reader/writer, reflection, parser and descriptors; exact integers, restored bounds and safe own fields. Actual Firestore transactions, bulk writes and Watch match stock protobuf. Legacy internal/tooling source remains attributed; unreleased and unadopted. |
| [vlong](packages/vlong) | long 5.3.2 | Independent 64-bit runtime and arithmetic kernel; complete integer/radix validation, native formatting, isolated small integers, protected constants and validated bytes. Original suite, mixed-signedness controls and exact protobuf/gRPC caller bytes verified. |
| [vobject-hash](packages/vobject-hash) | object-hash 3.0.0 | Retained comparison package, no current VPM runtime consumers; corrected binary framing, sparse arrays, map pairs, DataViews and file timestamps; zero dependencies. |
| [vgoogle-cloud-storage](packages/vgoogle-cloud-storage) | @google-cloud/storage 8.4.0 | Independent app-used Storage client: six VPM dependencies, own authenticated dispatch, resumable uploads, validated downloads, metadata/listing/deletion and signing; unused SDK administration runtime removed. Real HTTP and Firebase callers verified. |
| [vmime](packages/vmime) | mime 4.1.2; mime 3.0.0 Storage caller migration | Suffix-only lookup, atomic custom definitions, locked built-in mappings, frozen table arrays and both module systems; zero dependencies. |
| [vfast-xml-parser](packages/vfast-xml-parser) | fast-xml-parser 5.11.2 | Reusable parser setup, exact depth limits, deterministic filters, safer callbacks and stricter XML syntax checks; all six helpers use VPM. |
| [vfast-xml-builder](packages/vfast-xml-builder) | fast-xml-builder 1.3.1 | Bounded raw/ordinary traversal, deterministic filters, corrected array/text handling, readonly callback paths and faster serialization. |
| [vnodable-entities](packages/vnodable-entities) | @nodable/entities 3.1.0 | Strict numeric references, atomic registration/budgets, consistent XML-version reset, corrected tables, private state and complete custom-prefix encoding. |
| [vpath-expression-matcher](packages/vpath-expression-matcher) | path-expression-matcher 1.6.2 | Correct rooted/deep path matching, bracket-aware parsing, isolated matcher state/views, immutable compiled patterns and current XML/Storage caller checks. |
| [vxml-naming](packages/vxml-naming) | xml-naming 0.3.0 | Correct XML name ranges, consistent diagnostics, valid sanitization and bounded cache contracts; current XML parser/builder callers verified. |
| [vis-unsafe](packages/vis-unsafe) | is-unsafe 2.0.2 | Repeatable custom regex checks, isolated built-in patterns, validated custom contexts and combined HTML/XML scans; all nine heuristic contexts retained. |
| [vanynum](packages/vanynum) | anynum 1.0.1 | All 770 Unicode 18 decimal digits, 160 omitted upstream; compact lookup pages, preserved text/sign policy and self-contained types. |
| [vstrnum](packages/vstrnum) | strnum 2.5.1 | Consistent overflow/options, signed-zero and fractional-exponent fixes, repeatable regex exclusions, own-option reads and VPM Unicode normalization. |
| [vhtml-entities](packages/vhtml-entities) | html-entities 2.6.0 | Complete named tables; safe scalar/reference parsing, prototype-free named lookups, correct numeric attribute handling and fast plain-text/special-character paths. |
| [vretry](packages/vretry) | retry 0.13.1 | Zero dependencies; complete reset/timer cleanup, validated schedules, monotonic budgets, safe error accounting and guarded callbacks. |
| [vasync-retry](packages/vasync-retry) | async-retry 1.3.3 | VPM-only scheduler; immutable caller options, terminal bail, observed late failures and settled hook errors. |
| [vyocto-queue](packages/vyocto-queue) | yocto-queue 1.2.2 | Zero dependencies; constant-time FIFO operations, current live iteration/draining semantics, direct private-state initialization and CommonJS/ESM entry points. |
| [vp-limit](packages/vp-limit) | p-limit 7.3.3; 3.1.0 Storage caller coverage | VPM-only queue; avoids queue allocations for free slots, forwards wrapper arguments directly, preserves async context and current rejection safeguards. |
| [vpromisify](packages/vpromisify) | @google-cloud/promisify 6.2.1 | Zero dependencies; safe method wrapping, captured options, settled callbacks, thenable handling and unambiguous falsy rejections. |
| [vprojectify](packages/vprojectify) | @google-cloud/projectify 6.2.1 | Zero dependencies; literal token substitution, own-data traversal, null-prototype records, cycles and deep inputs. |
| [vpaginator](packages/vpaginator) | @google-cloud/paginator 7.2.0 | VPM-only dependency; isolated queries, nonmutating pages, backpressure, cancellation, validated limits and current Storage listings. |
| [vduplexify](packages/vduplexify) | duplexify 4.1.3 | Zero dependencies; native streams, settled teardown, preserved falsy end values, nonmutating options, explicit premature-close errors and current Storage/gax callers. |
| [vteeny-request](packages/vteeny-request) | teeny-request 11.1.1 | Four VPM dependencies; total deadlines, canceled connections, ordered multipart completion, immutable request options, bounded isolated proxy pools and safe error messages. |
| [vhttp-proxy-agent](packages/vhttp-proxy-agent) | http-proxy-agent 9.1.0; 7.0.2 caller coverage | Two VPM dependencies, prepared absolute requests, preserved streamed bodies, bounded TCP/TLS connections, credential-safe diagnostics and isolated configuration. |
| [vstream-events](packages/vstream-events) | stream-events 1.0.5 | Zero dependencies; independent once-only read/write notifications, exact method results and receivers, reentrant restoration and validation before mutation. |
| [vretry-request](packages/vretry-request) | retry-request 9.1.0 | Zero dependencies; cancelled backoff, once-only attempt settlement, monotonic retry budgets, bounded timers, isolated stream events and safe transport teardown. |
| [vgoogle-auth-library](packages/vgoogle-auth-library) | google-auth-library 11.3.2 | Independent backend auth runtime; four VPM dependencies, isolated JWT caches, shared refreshes, encoded Compute audiences, safe request retries and strict ID-token verification. |
| [vgcp-metadata](packages/vgcp-metadata) | gcp-metadata 9.2.3 | Entirely VPM runtime tree; first-success endpoint races, finite deadlines, direct requests, credential-safe errors/logs, bounded bulk reads and endpoint-aware availability caching. |
| [vjson-bigint](packages/vjson-bigint) | json-bigint 1.0.0 | Zero dependencies; exact numeric wrappers/native bigints, strict JSON syntax, bounded parsing, exact prototype-key policies, reentrant serialization and safe replacers. |
| [vgoogle-logging-utils](packages/vgoogle-logging-utils) | google-logging-utils 2.1.1 / 0.0.2 | Current activation/stdout behavior, structured filtering and protected message fields, public custom-backend support, stable logger identity, correct chaining, inert disabled loggers and isolated sink failures; zero dependencies. |
| [vgtoken](packages/vgtoken) | gtoken 7.1.0 | Shared forced refreshes, cached RSA key imports, validated expiry, bounded exchanges, credential-safe errors and POST-body revocation on the VPM HTTP/signing stack. |
| [vgaxios](packages/vgaxios) | gaxios 8.3.2 | Native fetch by default, modern Headers/Response APIs, isolated error state, bounded retries/streams/redirects and VPM transport for Node agents, proxies and mTLS. |
| [vnode-fetch](packages/vnode-fetch) | node-fetch 2.7.0 | Native URL handling, checked limits, cross-origin credential isolation, reliable stream cancellation and byte-preserving body collection. |
| [vuuid](packages/vuuid) | uuid 9.0.1 | Native name hashing, nonmutating random input, checked byte/clock/buffer bounds and exact UUID validation; zero dependencies. |
| [vextend](packages/vextend) | extend 3.0.2 | Own enumerable strings and symbols, inherited-target isolation, cycle/shared-reference preservation and lazy iterative merging. |
| [vis-stream](packages/vis-stream) | is-stream 2.0.1 | Rejects null internal stream state and avoids duplicate pipe probes in duplex/transform checks. |
| [vhttps-proxy-agent](packages/vhttps-proxy-agent) | https-proxy-agent 7.0.6 | Bounded CONNECT parsing and deadlines, linear fragmented-header buffering, isolated TLS policies, cancellation cleanup, safe header snapshots and preserved tunnel bytes. |
| [vagent-base](packages/vagent-base) | agent-base 9.0.0 / 7.1.4 | Structural delegation with guarded dispatch, CommonJS and ESM exports, zero dependencies, bounded async connects, cancellation cleanup, queue failure recovery, delegation-cycle rejection, private JSON errors and exact byte collection. |
| [vjwks-rsa](packages/vjwks-rsa) | jwks-rsa 4.1.0; retained 3.2.2 coverage | One dependency, native public-key import, shared concurrent retrieval, immutable cached keys, bounded HTTP requests, exact IDs and algorithm agreement. |
| [vjsonwebtoken](packages/vjsonwebtoken) | jsonwebtoken 9.0.3 | Two dependencies, finite claim/time validation, reliable callbacks, direct HMAC key import and bounded public-key reuse. |
| [vjws](packages/vjws) | jws 4.0.1 | Exact byte payloads, UTF-8 headers, canonical compact parsing, algorithm agreement, bounded header reuse and linear stream collection using vjwa. |
| [vjwa](packages/vjwa) | jwa 2.0.1 | Zero dependencies, native ECDSA signature format, canonical encodings, explicit key/algorithm matching and bounded public-key reuse. |
| [vfunctions-framework](packages/vfunctions-framework) | @google-cloud/functions-framework 5.0.5 | Independent VPM runtime, portable types, isolated request context, exact buffer-view logging, thenable handling, Bun event support, and corrected timeout lifecycle. |
| [vread-package-up](packages/vread-package-up) | read-package-up 11.0.0 | Zero dependencies for raw manifest lookup, explicit boundaries, descriptor checks and cleanup, strict UTF-8, and errors without source contents. |
| [vminimist](packages/vminimist) | minimist 1.2.8 | Coherent transitive aliases, boolean-alias fixes, own-property configuration, reserved positional arrays, validated snapshots, and non-variadic argument tails. |
| [vcors](packages/vcors) | cors 2.8.5 / 2.8.6 | Compiled static policies, isolated RegExp state, once-only callbacks, dynamic denial cache variation, validated headers, coherent preflight framing, and one dependency instead of two. |
| [vexpress](packages/vexpress) | express 5.3.0 | Entirely VPM dependency tree, exact binary-view responses, coherent framing, validated settings/registration, nonmutating options, once-only view completion, and specialized response paths. |
| [vrouter](packages/vrouter) | router 2.3.0 | Isolated RegExp state, prototype-safe parameters, atomic handler registration, single-read thenables, and pathname-only dispatch. |
| [vdepd](packages/vdepd) | depd 2.0.0 | Private warning state, transparent function/constructor wrappers, receiver-aware property writes, named function owners and cited eval callers. |
| [vpath-to-regexp](packages/vpath-to-regexp) | path-to-regexp 8.4.2 | Span-based parsing, isolated compiled tokens, lossless parameter names, less decoding allocation, and validated route configuration. |
| [vproxy-addr](packages/vproxy-addr) | proxy-addr 2.0.8 | Independent compiler with merged intervals, binary search, direct mapped-address handling and socket-first hop selection. |
| [vipaddr](packages/vipaddr) | ipaddr.js 1.9.1 / 2.5.0 | Independent network-word implementation with strict validation, isolated address state, indexed CIDR pairs and preserved IPv6 bits. |
| [vforwarded](packages/vforwarded) | forwarded 0.2.0 | Independent socket-first extraction with single reads, own-header lookup and HTTP space/tab handling. |
| [vee-first](packages/vee-first) | ee-first 1.1.1 | Once-only event dispatch, registration rollback, and cleanup under reentrant event hooks. |
| [von-finished](packages/von-finished) | on-finished 2.4.2 | Private callback queues, async resources released after dispatch, and more reliable socket-listener cleanup. |
| [vparseurl](packages/vparseurl) | parseurl 1.3.3 | Private caches, frozen-request support, cache keys isolated from mutable results, and explicit invalidation. |
| [vencodeurl](packages/vencodeurl) | encodeurl 3.0.1 | Independent bounded-run URL encoder; named current API, explicit HTTP compatibility entry and large-input acceptance. |
| [vescape-html](packages/vescape-html) | escape-html 1.0.3 | Independent table-driven entity encoding and literal-span search; full output/coercion differential checks and installed HTTP callers. |
| [vstatuses](packages/vstatuses) | statuses 3.0.0; 2.0.2 compatibility | Independent current predicates/data and explicit legacy HTTP entry; immutable tables and strict legacy lookup. |
| [vms](packages/vms) | ms 2.1.3 | Independent bounded duration scanner and formatter; preserves symmetric negative rounding, consistent plurals, and non-coercing errors. |
| [vdebug](packages/vdebug) | debug 4.4.3 | Independent logger and environment adapters, preserving compiled filters, monotonic elapsed timing, coherent snapshots and native terminal color detection. |
| [vfinalhandler](packages/vfinalhandler) | finalhandler 2.1.1 | Once-only responses, checks after request draining, consistent HTTP framing, integer statuses, and copied error-header arrays. |
| [vhttp-errors](packages/vhttp-errors) | http-errors 2.0.1 | Independent native-Error construction; one dependency, strict statuses, safe own properties, subclass and cross-realm identity preservation. |
| [vetag](packages/vetag) | etag 2.0.0 | Independent current SHA-256 tags plus explicit legacy validators; strict metadata and cross-realm byte views. |
| [vfresh](packages/vfresh) | fresh 3.0.0 | Independent current freshness/precondition/range APIs, strict tags and explicit HTTP compatibility. |
| [vrange-parser](packages/vrange-parser) | range-parser 2.0.0; legacy 1.2 callers | Independent strict decimal scanner, current status/result API, formatter and stable merging. Explicit legacy entry preserves Express/send contracts. 117 upstream tests plus generated bounds/header checks. [Isolated measurements](packages/vrange-parser/bench/README.md). |
| [vmime-db](packages/vmime-db) | mime-db 1.54.0 | Immutable records and extension arrays, prototype-free dictionaries, precise types, and a verified data snapshot. |
| [vmime-types](packages/vmime-types) | mime-types 3.0.2 | Independent runtime preserving all 1,239 extension mappings; exact charset parameters, immutable tables, prepared headers and named ESM exports. 47 upstream tests. [Isolated measurements](packages/vmime-types/bench/README.md). |
| [vsend](packages/vsend) | send 1.2.1 | Strong conditional checks, GET-only ranges, validated option snapshots, and guarded file-stream cleanup. |
| [vserve-static](packages/vserve-static) | serve-static 2.2.1 | Redirects preserve shared URL caches, configuration is validated and snapshotted at startup, and generated responses clear incompatible headers. |
| [vcontent-type](packages/vcontent-type) | content-type 3.1.1 | Independent parser, formatter and slice validators; isolated parameter maps, validated inputs and span-based quoted values. |
| [vmedia-typer](packages/vmedia-typer) | media-typer 2.0.0 | ASCII validation before lowercasing, consistent suffix round trips, and complete subtype length enforcement. |
| [vtype-is](packages/vtype-is) | type-is 3.0.0 | Independent compiled parameter matching with own-value validation; explicit 2.1.0 caller adapter. |
| [vnegotiator](packages/vnegotiator) | negotiator 1.1.0 | Independent ranking, compatible quality values, parameter specificity, stable duplicate ordering, and one parse per offered value. |
| [vaccepts](packages/vaccepts) | accepts 2.0.0 | Validated offers even without Accept, distinct empty-header behavior, coherent replacement headers, and VPM negotiation throughout. |
| [vbytes](packages/vbytes) | bytes 3.1.2 | Single-pass integer limits, exact decimal scaling, explicit errors for malformed input and literal group separators. |
| [viconv-lite](packages/viconv-lite) | iconv-lite 0.7.3 | Complete encoding tables, corrected multibyte/UTF-7 chunk boundaries, safer option and stream lifecycles, and removal of safer-buffer. |
| [vraw-body](packages/vraw-body) | raw-body 3.0.2 | Premature-close settlement, strict byte counts, earlier length rejection, controlled chunk/decoder errors, and an entirely VPM dependency tree. |
| [vnanoid](packages/vnanoid) | nanoid 6.0.2; app 3.3.11 | Independent secure and non-secure identifiers, platform cryptography, unbiased custom alphabets, explicit invalid-input rejection and independently owned random bytes. Unchanged PostCSS 8.5.8 caller, browser crypto, types and exact archives verified. [Measurements](packages/vnanoid/bench/results/README.md); non-secure generation preserves one fresh draw per symbol with fixed-length caller optimization. [Before/after](packages/vnanoid/bench/non-secure/README.md). Release/adoption remain separate. |
| [vmobile-detect](packages/vmobile-detect) | mobile-detect 1.4.5 | Independent, dependency-free `mobile()` for FuseScrollbars. Across 12,720 simulated decisions, three non-handheld agents intentionally keep desktop scrolling. [Measurements](packages/vmobile-detect/bench/README.md) |
| [vjs-cookie](packages/vjs-cookie) | js-cookie 3.0.8; app 3.0.5 | Independent zero-dependency browser cookie API. Safe prototype-named data, own-only attributes, explicit invalid expiry/control-character rejection, converter/default snapshots and live reads. Unchanged Amplify CookieStorage, native browser path/expiry, types and exact archives verified. [Measurements](packages/vjs-cookie/bench/results/README.md). [Published js-cookie-3.0.8](https://github.com/VentiMath/vpm/releases/tag/js-cookie-3.0.8); public URLs, original-name overrides, source hashes and fresh/frozen installs verified. App adoption remains separate. |
| [vqs](packages/vqs) | qs 6.17.2 | Independent field and path parser with no runtime dependencies, native percent encoding, validated numeric limits, no parameter-limit wraparound, and wide-array serialization without variadic calls. |
| [vonce](packages/vonce) | once 1.4.0 | Independent callback wrapper with private state, descriptor-preserving metadata and no wrappy dependency. |
| [vmerge-descriptors](packages/vmerge-descriptors) | merge-descriptors 2.0.0 | Independent runtime with symbol support, ordered proxy operations and live property descriptors. [Benchmarks](packages/vmerge-descriptors/bench/README.md). |
| [vcookie-signature](packages/vcookie-signature) | cookie-signature 1.2.2 | Independent HMAC implementation, strict base64 validation and fixed-size digest comparison. |
| [vvary](packages/vvary) | vary 2.0.0; legacy 1.1 callers | Independent current parse/format/append/response APIs plus explicit Express/CORS legacy entry. Header safety, input snapshots, no-op write avoidance and set-based large-list merging. [Isolated measurements](packages/vvary/bench/README.md). |
| [vcookie](packages/vcookie) | cookie 2.0.2; Express legacy 0.7.2 | Independent current and legacy APIs; isolated maps, single-read attributes, genuine Dates, current expiry bounds and safe integer ages. Complete current upstream suite passes unchanged. [Isolated measurements](packages/vcookie/bench/README.md). |
| [vcontent-disposition](packages/vcontent-disposition) | content-disposition 3.1.0; Express 5.3.0 caller | Independent parser and formatter; current extended-key normalization, isolated maps, single-read options and duplicate-name safeguards. Full upstream acceptance with five documented expectation changes. [Isolated measurements](packages/vcontent-disposition/bench/README.md). |
| [vbody-parser](packages/vbody-parser) | body-parser 2.4.0 | Compressed-request abort handling, safe form bounds, validated option snapshots, nonmutating callback errors, and an entirely VPM dependency tree. |
| [vundici-types](packages/vundici-types) | undici-types 6.21.0 | Four Fetch signature fixes, complete original API coverage, and a focused web-types entry point. |
| [vnode-types](packages/vnode-types) | @types/node 22.20.5 | Complete Node 22 declarations using VPM web types, a smaller loaded compiler graph, and compatibility for legacy Node type references. |

## Current verification

CI runs the package tests on Node 24 and Bun, with runtime-specific skips
recorded by the tests. All 404 Node runtime packages' public declarations compile
without ambient Node, Undici or DOM types using the configured TypeScript 7
compiler in NodeNext and bundler resolution modes. The catalog covers **553 packages**, including fourteen declaration-only packages and
packages with browser types `vtiptap-react`, `vtiptap-pm`, `vreact-google-maps-api`, `vgooglemaps-js-api-loader`, `vprosemirror-gapcursor`, `vprosemirror-dropcursor`, `vtiptap-extensions`, `vtiptap-extension-list`, `vtiptap-extension-text`, `vtiptap-extension-document`, `vtiptap-extension-hard-break`, `vtiptap-extension-paragraph`, `vtiptap-starter-kit`, `vtiptap-extension-horizontal-rule`, `vtiptap-extension-heading`, `vtiptap-extension-blockquote`, `vtiptap-extension-code-block`, `vtiptap-extension-code`, `vtiptap-extension-strike`, `vtiptap-extension-italic`, `vtiptap-extension-bold`, `vtiptap-extension-task-list`, `vtiptap-extension-task-item`, `vtiptap-extension-image`, `vtiptap-extension-typography`, `vtiptap-extension-link`, `vtiptap-extension-text-align`, `vtiptap-extension-highlight`, `vtiptap-extension-underline`, `vtiptap-extension-superscript`, `vtiptap-extension-subscript`, `vjsdom`, `vtesting-library-react`, `vtesting-library-dom`, `vdom-accessibility-api`, `vlucide-react`, `vmui-icons-material`, `vmui-x-date-pickers`, `vmui-lab`, `vmobile-detect`, `vcss-box-model`, `vuse-sync-external-store`, `vfullcalendar-react`, `vtanstack-react-query`,
`vemotion-sheet`, `vemotion-utils`, `vemotion-serialize`,
`vemotion-use-insertion-effect-with-fallbacks`, `vemotion-cache`,
`vemotion-react`, `vemotion-styled`, `vfloating-ui-utils`, `vfloating-ui-core`, `vfloating-ui-dom`, `vfloating-ui-react-dom`, `vfloating-ui-react`, `vtabbable`, `vuse-callback-ref`, `vuse-sidecar`, `vget-nonce`, `vreact-style-singleton`, `vreact-remove-scroll-bar`, `vreact-remove-scroll` and `varia-hidden`, whose declarations are checked with DOM
(and React where needed) types in their fixtures.

All runtime packages declare Node.js 24+; CI and performance work target Node.js
24 and Bun. Earlier Node versions are outside the current support contract. Packages
include their own TypeScript declarations and provide CommonJS and native ES
module imports. CI runs the package and integration suites on these same two
runtimes. Separate archive gates verify npm/Bun installation,
exported files, module imports and TypeScript 7 consumers. Test fixtures and
benchmarks are excluded from installable archives.

The [gax fixture](scripts/gax-conformance/README.md) adds 751 active cases and four
original skips on both runtimes, with one explicit strict-ProtoJSON expectation
change. Local Firestore 9.4.0 tests exercise generated RPCs, `getAll`, transactions,
batch commits and streamed queries. Real REST and current SDK 3.0.0 tracing
controls pass. Its 28 focused tests and three new retry-status tests are included
in the root count.

The [OpenTelemetry fixture](scripts/otel-conformance/README.md) adds 1,151 unchanged
upstream common cases, 11,000 deterministic valid-input comparisons and original
bug controls. SDK 3.0.0 and gax 6.14.0 tracing checks pass on both runtimes. Nine
focused tests are included in the root count.

The [gRPC fixture](scripts/grpc-conformance/README.md) adds 499 active upstream
cases, 1,504 differential comparisons and twelve local interoperability/Firestore/TLS
calls. Node passes all active upstream cases; Bun retains two failures matched
against the original transport in the same invocation. Nine upstream skips remain.

The [ordered-map fixture](scripts/ordered-map-conformance/README.md) adds all 14
unchanged upstream tests, 54,500 deterministic differential operations/bounds,
four original-package bug controls and all seven real Channelz handlers on each
runtime. Seven focused tests are included in the root count.

The [gRPC loader fixture](scripts/grpc-loader-conformance/README.md) adds all eight
upstream runtime tests without assertion changes or skips, 185 comparison groups
and eleven local gRPC calls, including the generated Firestore client, on each
runtime. Its 18 focused tests are included in the root count. The code-generation
CLI is outside this runtime package.

The [camel-case fixture](scripts/camelcase-conformance/README.md) adds 347,735
exact comparisons with 4.3.0, two unchanged canonical tests (twelve assertions),
upstream controls for three coercion fixes and 43 instrumented gRPC/Google caller
conversions on each runtime. Eighteen focused tests are in the root count.

The [Express conformance suite](scripts/express-conformance/README.md) adds
1,261 upstream tests on Node 24, with documented expectation changes for VPM
behavior. Bun runs 1,255 with six upstream-reproduced runtime limitations.
The [Functions Framework suite](scripts/framework-conformance/README.md) adds
105 upstream tests on each runtime, with no assertion changes or skips.
The [JWT suite](scripts/jwt-conformance/README.md) adds 512 cases on Node and
509 on Bun, with three documented Bun limitations. The
[JWKS suites](scripts/jwks-conformance/README.md) add 96 current and 88 retained cases on each runtime
without skips, with one timeout-code correction. The
[router suite](scripts/router-conformance/README.md) adds router 2.2.0's 694
unchanged tests on Node; Bun runs 693, with one upstream-reproduced `OPTIONS *`
limitation. These upstream suites are separate from the root test count.
The [Agent suite](scripts/agent-conformance/README.md) adds all 16 current and 15 older upstream
cases on both runtimes, with documented fixture adaptations and current ESM
proxy caller checks. The
[HTTPS proxy suite](scripts/https-proxy-conformance/README.md) adds all 18 local
upstream cases on each runtime, also checked against upstream itself.
The [Google HTTP fixture](scripts/google-http-conformance/README.md) adds 90
extend assertions (one obsolete intrinsic-removal test skipped), 47 is-stream
assertions, 45 UUID tests, 214 Fetch tests (two conditional tests pending) and
133 applicable Gaxios 8 tests (three private/packaging cases excluded), 45 gtoken tests, 27 logging suite entries across two versions, 18 json-bigint tests
and 77 metadata tests on both runtimes. Its documented adaptations are also checked
against the published upstream implementations. The [Google Auth suite](scripts/google-auth-conformance/README.md)
adds 545 selected upstream tests on each runtime, with original upstream controls
and 17 focused VPM regression/consumer tests in the root suite. The
[retry-request suite](scripts/retry-request-conformance/README.md) adds all 30
upstream tests on each runtime, upstream controls, deterministic timer checks and
current Cloud Storage/google-gax caller checks; 30 VPM regression tests are in the
root suite. The [stream-events suite](scripts/stream-events-conformance/README.md)
adds all four upstream tests on both runtimes, independent bug controls and
teeny-request download checks; 21 focused VPM tests are in the root suite.
The [teeny-request suite](scripts/teeny-conformance/README.md) adds all 116 active
upstream cases on both runtimes, with two retained upstream skips, explicit
control outcomes and Cloud Storage multipart caller checks. Its 28 focused
regression tests are in the root suite. The
[duplexify suite](scripts/duplexify-conformance/README.md) adds all 16 upstream
cases and 37 original assertions on both runtimes, plus one VPM premature-close
assertion. Its 32 focused root tests and current Storage/gax callers exercise
buffering, dynamic attachment, pending-operation settlement and cancellation.

The [paginator suite](scripts/paginator-conformance/README.md) adds all 65
upstream cases on both runtimes and original controls, plus current Storage
listing checks. Its 28 focused regression tests are in the root suite.

The [Cloud utility suite](scripts/cloud-utils-conformance/README.md) adds 27
promisify and five projectify upstream cases with original controls on both
runtimes, plus actual Storage wrapper/decorator checks. Its 36 focused tests
are in the root suite.

The [Queue and concurrency suite](scripts/queue-limit-conformance/README.md) adds
all seven queue and 30 limiter upstream cases with original controls on both
runtimes. Its 23 focused tests are in the root suite; actual Storage batch methods
exercise six limiters and 125 tasks, also checked with upstream 3.1.0 and 7.3.3.

The [retry suite](scripts/retry-conformance/README.md) adds 26 retry and nine
async-retry upstream cases with original controls on both runtimes. Its 35 focused
tests are in the root suite. Storage multipart methods execute 15 retry operations
and 21 attempts; the fixture documents existing SDK observation and resumption
limitations separately from retry-package fixes.

The [HTML entity suite](scripts/entities-conformance/README.md) adds all 30
upstream runtime/metadata cases with controls, including every HTML5 named entry.
Its 21 focused root tests cover all level/mode combinations, malformed references
and seeded inputs. Actual Storage ApiError methods decode 16 string/Buffer bodies
and preserve structured-message bypass behavior.

The [numeric suite](scripts/numbers-conformance/README.md) retains 32 anynum and
47 strnum cases with original controls on both runtimes. Its 14 focused tests
and one conformance gate are in the root suite; current XML/Storage callers
exercise 70 instrumented numeric conversions.

## Dependency scope

The Express application stack is implemented throughout: `vexpress` has 28 direct
and 39 total external runtime dependencies, all VPM packages.
`vfunctions-framework` uses five direct and 42 total external VPM packages.
`vcors` uses only
`vvary`. Built-in Node modules are not external dependencies.

| Replacement | Upstream direct dependencies | VPM direct dependencies |
| --- | ---: | ---: |
| `vemotion-babel-plugin` | 11 (Babel helpers and runtime, babel-plugin-macros, source-map, convert-source-map, find-root, escape-string-regexp, stylis, three Emotion packages) | 3 (`vemotion-hash`, `vemotion-serialize`, `vstylis`) |
| `vemotion-styled` | 6 (four Emotion packages, `@emotion/babel-plugin`, `@babel/runtime`; React and `@emotion/react` peers) | 4 (VPM Emotion packages; React and `vemotion-react` peers) |
| `vemotion-react` | 8 (five Emotion packages, `@emotion/babel-plugin`, `@babel/runtime`, `hoist-non-react-statics`; React peer) | 4 (VPM Emotion packages; React peer) |
| `vemotion-cache` | 5 (four Emotion packages, `stylis`) | 3 (`vemotion-sheet`, `vemotion-utils` declarations, `vstylis`) |
| `vemotion-is-prop-valid` | 1 (`@emotion/memoize`) | 1 (`vemotion-memoize`) |
| `vemotion-use-insertion-effect-with-fallbacks` | 0 (React peer) | 0 (React peer) |
| `vemotion-serialize` | 5 (four Emotion packages, `csstype`) | 4 (VPM Emotion packages; `csstype` peer, types only) |
| `vemotion-sheet` | 0 | 0 |
| `vemotion-utils` | 0 (its types import the undeclared `@emotion/sheet`) | 1 (`vemotion-sheet`, for its types) |
| `vemotion-hash` | 0 | 0 |
| `vemotion-memoize` | 0 | 0 |
| `vemotion-unitless` | 0 | 0 |
| `vemotion-weak-memoize` | 0 | 0 |
| `vstylis` | 0 | 0 |
| `vtanstack-query-core` | 0 | 0 |
| `vtanstack-react-query` | 1 (`@tanstack/query-core`; React peer) | 1 (`vtanstack-query-core`; React peer) |
| `vfullcalendar-react` | 3 (`@full-ui/headless-calendar`, `@fullcalendar/core`; `temporal-polyfill` peer) | 2 (`vfull-ui-headless-calendar`, `vfullcalendar-core`; React peers) |
| `vfullcalendar-core` | 2 (`@full-ui/headless-calendar` and `temporal-polyfill` peers) | 0 |
| `vfull-ui-headless-calendar` | 1 (`temporal-polyfill` peer) | 0 |
| `vfirebase-functions` | 5 (including `@types/cors` and `@types/express`) | 3 (`vcors`, `vexpress`, `vprotobufjs`; `vfirebase-admin` peer) |
| `vfirebase-admin` | 9 (including `@firebase/database-compat`, `@firebase/database-types` and `@fastify/busboy`) | 5 (3 direct, 2 optional; app-option comparison internal) |
| `vgoogle-cloud-firestore` | 6 (including `@google-cloud/firestore-api` ^0.2.0, which adds a second `google-gax`) | 5 (all VPM, one gax stack; snapshot index internal) |
| `vgoogle-cloud-firestore-api` | 2 | 3 (`vgoogle-gax`, `vgoogle-logging-utils`, `vlong`; logging is imported directly so import does not load gax) |
| `vfunctional-red-black-tree` | 0 | 0 |
| `vfast-deep-equal` | 0 | 0 |
| `vgoogle-gax` | 11 | 9 (all VPM; node-fetch and object-hash removed) |
| `vopentelemetry-api` | 0 | 0 |
| `vgrpc-js` | 2 | 1 (`vgrpc-proto-loader`; numeric Channelz registry is internal) |
| `vordered-map` | 0 | 0 |
| `vgrpc-proto-loader` | 4 (including CLI-only `yargs`) | 3 (`vlodash.camelcase`, `vlong`, `vprotobufjs`; runtime API only) |
| `vlodash.camelcase` | 0 | 0 |
| `vproto3-json-serializer` | 1 | 1 (`vprotobufjs`) |
| `vprotobufjs` | 1 | 1 (`vlong`) |
| `vlong` | 0 | 0 |
| `vobject-hash` | 0 | 0 |
| `vgoogle-cloud-storage` | 14 | 6 (all VPM) |
| `vmime` | 0 | 0 |
| `vfast-xml-parser` | 6 | 6 (all VPM) |
| `vfast-xml-builder` | 2 | 2 (both VPM) |
| `vnodable-entities` | 0 | 0 |
| `vpath-expression-matcher` | 0 | 0 |
| `vxml-naming` | 0 | 0 |
| `vis-unsafe` | 0 | 0 |
| `vanynum` | 0 | 0 |
| `vstrnum` | 1 | 1 (`vanynum`) |
| `vhtml-entities` | 0 | 0 |
| `vretry` | 0 | 0 |
| `vasync-retry` | 1 | 1 (all VPM) |
| `vyocto-queue` | 0 | 0 |
| `vp-limit` | 1 | 1 (all VPM) |
| `vpromisify` | 0 | 0 |
| `vprojectify` | 0 | 0 |
| `vpaginator` | 1 | 1 (all VPM) |
| `vduplexify` | 4 | 0 |
| `vteeny-request` | 4 | 4 (all VPM) |
| `vstream-events` | 1 | 0 |
| `vretry-request` | 1 | 0 |
| `vgoogle-auth-library` | 6 | 4 |
| `vgtoken` | 2 | 2 |
| `vgaxios` | 3 | 3 |
| `vnode-fetch` | 1 | 1 |
| `vjwks-rsa` | 6 | 1 |
| `vjsonwebtoken` | 10 | 2 |
| `vjws` | 2 | 1 |
| `vjwa` | 3 | 0 |
| `vhttp-errors` | 5 | 1 |
| `viconv-lite` | 1 | 0 |
| `vraw-body` | 4 | 3 |
| `vqs` | 2 | 0 |
| `vonce` | 1 | 0 |
| `vrouter` | 5 | 3 |
| `vcors` | 2 | 1 |
| `vread-package-up` | 3 | 0 |
| `vfunctions-framework` | 7 | 5 |

`vnode-fetch` replaces the three-package legacy URL subtree with native URL
support and retains `viconv-lite` for the optional legacy conversion API.
`vgaxios` has seven total external runtime dependencies, all VPM packages.
`vgtoken` adds service-account exchanges using `vgaxios` and `vjws`; its entire
10-package external runtime tree is VPM.
Other runtime replacements retain their direct dependency counts. `vqs` removes
an 18-package transitive tree from that branch; packages elsewhere may still need
some of those helpers. `vdebug` uses built-in terminal detection instead of
loading the optional `supports-color` peer. `vrouter` handles thenables internally.
`vread-package-up` removes a 20-package installed transitive branch, including
declaration-only packages, by supporting raw metadata without npm normalization.

The complete external VPM trees contain 13 packages for `vsend`, 15 for
`vserve-static` and `vbody-parser`, and four each for `vrouter`, `vtype-is`,
`vaccepts` and `vraw-body`. Each package README describes its own dependencies.

## The target dependency graph

This section describes the HTTP/cloud comparison graph, not the entire backend.
[Current backend coverage](docs/BACKEND.md) also includes the application payment
and image dependencies. The reproducible
[consumer fixture](scripts/consumers/package.json) pins Functions Framework 5.0.2,
Firebase Functions 7.4.0, Express 5.3.0, body-parser 2.4.0, router 2.2.0,
send 1.2.1, serve-static 2.2.1, cors 2.8.6 and qs 6.17.0. This is an isolated
compatibility target; changing it does not upgrade or deploy an application.

Parent versions determine consumer compatibility baselines; latest stable
upstream releases determine the forward-looking API target. Express 5.3.0 and
body-parser 2.4.0 use content-type 2.1.0, shared with type-is and negotiator. Older callers
passed a request object where 2.x requires a string, so overriding their parser
alone would lose charset information. Firebase Functions 7.4.0 removes the
previous Express 4 branch. Platform types have their own documented baselines.

The fixture also includes Firebase Admin and JWT consumers: `vjsonwebtoken`
validates claims, expiry durations reach `vms`, signatures reach `vjwa` through `vjws`, and proxy agents
reach `vdebug`. `vhttps-proxy-agent` uses `vagent-base` for the pinned HTTP CONNECT transport
used by `vgaxios` for Node-agent and proxy requests. Current Gaxios 7.1.3/8.3.2
are aliased; older Gaxios 6 callers remain version gaps. `vnode-fetch` replaces Fetch 2.7.0;
`vextend` and UUID 9’s `vuuid` are version-scoped aliases too. `vis-stream`
remains available, but is no longer called by the upgraded HTTP client.
Google `JWTAccess` signing also runs through `vjws` and `vjwa`. The separate
Google Auth 11.3.2 fixture is aliased to `vgoogle-auth-library` for current headers,
project lookup and Storage-style signing; installed version 9 callers remain uncovered.
Firebase Admin's JWKS fetcher and public-key verifier use `vjwks-rsa`.
The wider frameworks, authentication libraries and Google SDKs still contain upstream dependencies.
A complete VPM Express tree does not mean the entire backend has been replaced.

Uncovered versions are reported rather than silently substituted. In this graph,
`form-data` 2.5.5 arrives through `@types/request` under `retry-request` and brings
mime-types 2.1.35 and mime-db 1.52.0. That branch is not exercised by the runtime
gate. `agent-base` 6.0.2 under older `https-proxy-agent` 5.0.1 and
`http-proxy-agent` 5.0.0 also remains uncovered; the 7.1.4/9.0.0 replacement is not
substituted across that API boundary. Separate development fixtures can also retain older HTTP utility versions.

### The integration gate

[`scripts/integration.cjs`](scripts/integration.cjs) runs **246 HTTP checks per
runtime**, plus **six Functions Framework startup-option scenarios** and **122
raw-manifest comparisons**. It substitutes matching package versions inside its
own process, serves Firebase `onRequest` handlers and Express applications through
`vfunctions-framework`, and exercises a direct parser application. Its coverage includes:

- Routing, parameters, wildcards, mounted applications, async errors, HEAD/OPTIONS,
  proxy trust, IPv4/IPv6 addresses and deprecation warnings.
- JSON, forms, raw/text bodies, compression, charset conversion, request limits,
  disconnected streams, malformed inputs and query parsing.
- Response negotiation, status/framing rules, headers, cookies and signatures,
  downloads, static files, ranges, validators and redirects.
- CORS reflection, allow/deny decisions, repeatable RegExp policies, duplicate
  callbacks, cache variation and preflight framing.
- CommonJS, ESM and nested-package handler loading through the framework, followed
  by an HTTP request to each loaded handler. These three requests are included in
  the HTTP count.
- Framework CLI/environment precedence, option types and errors, application
  startup callbacks, symbol descriptors, JWT expiry durations and debug output.
- All 12 signed JWT algorithms through `vjsonwebtoken`, including synchronous and
  callback-based signing, Unicode key IDs, tamper rejection, claim boundaries and
  asynchronous key resolution, plus offline Google `JWTAccess` signing through
  `vjws` and `vjwa`.
- Firebase Admin JWKS retrieval, cache reuse, signature verification and unknown-key
  rejection through its actual consumers, plus JWT key resolution via `vjwks-rsa`.

- Actual HTTP and TLS tunnels through `vhttps-proxy-agent` in place of
  `https-proxy-agent` 7.0.6, using `vagent-base`, including keep-alive reuse and a `gaxios` request. These seven
  requests are separate from the 246 HTTP application checks.

- Actual teeny-request multipart uploads and Google HTTP JSON requests, multipart
  uploads and retries exercise the new HTTP-client aliases. These five requests
  are separate from the 246 application checks.
- Current Cloud Storage 8.4.0 callback/download retries and multipart uploads
  exercise `vteeny-request` through five additional attempts with
  `vretry-request`. The original teeny caller separately verifies both proxy
  protocols against `vhttp-proxy-agent`; alias scope and controls remain explicit.
- Google auth’s actual `JWT.authorize()` and `fetchIdToken()` methods exchange
  synthetic access/ID tokens through `vgtoken` and `vgaxios`, with native RSA
  verification of each emitted assertion. These two local requests are also
  separate from the application HTTP count.

The gate checks that every configured target is installed and exercised. VPM
exports are instrumented before consumers load, so calls through VPM dependencies
count too. It checks the single shared content-type 2.x copy and its four callers.
Version mismatches remain visible in its report. The VPM framework directly uses
its own reader, removing the previous dynamic-import loader adapter. The upstream
ESM reader remains intact for differential checks; installed fixture files are
unchanged.

Consumer configuration affects reachability. Functions Framework disables ETags
on its own app, so validator tests also use application responses and static files.
Firebase handles errors thrown by plain handlers itself; finalhandler is exercised
through Express applications. Framework body parsing runs before handlers, so
parser-specific limits are also checked in a direct application.

## vuse-sidecar

All seven use-sidecar 1.1.3 APIs are independently implemented for React 19,
removing tslib and detect-node-es. Registration cleanup is constant-time and
specific to one registration, including duplicates and NaN. Async writes share
a scheduled FIFO delivery. Cache keys include both importer and medium; late
requests and discarded StrictMode effects cannot replace the active result.

Load failures are handled and reach the configured error callback; fallback
nodes render correctly. Render-prop publication uses a committed component
effect instead of invoking hooks inside the callback, and child closures stay
current. Original controls record each deliberate correction. All 14 original
tests and 14 focused groups pass on Node/Bun, plus three isolated error controls
and the actual react-remove-scroll sidecar lifecycle. Clean archives verify
CJS/ESM, SSR, browser bundling and strict TypeScript 7 consumers. Built but not
released or adopted. [Contract](packages/vuse-sidecar/README.md),
[fixture](scripts/sidecar-conformance/README.md) and
[isolated measurements](packages/vuse-sidecar/bench/results/README.md).

## vuse-callback-ref

Independent **use-callback-ref 1.3.3** APIs for the scroll-lock UI beneath Radix.
All nine exports, no runtime dependencies and React 19 as a peer. Merged refs
preserve falsy defaults and snapshot membership so mutated input arrays detach
removed refs correctly. All merged assignments are attempted before rethrowing
a callback error. The 22 original tests plus four control/caller groups pass
on Node and Bun; packed SSR, browser and TypeScript 7 consumers pass.

Fresh case/implementation-isolated measurements record cached callback assignment
at 16 → 8 ns on Node and 3 → 2 ns on Bun. Updating and clearing two merged refs
records 40 → 22 ns on Bun. Observable-ref creation costs 32 → 36 ns on Bun
(+14.1%, about 4 ns); Node creation and both SSR cases are inconclusive. The full
[report](packages/vuse-callback-ref/bench/results/README.md) retains every result
and control. [Contract and limits](packages/vuse-callback-ref/README.md).
Built, unreleased and not adopted; no complete scroll-lock or application-speed claim.

## vredux

Independent **Redux 5.0.1** runtime for the dependency beneath DND18. Zero runtime
dependencies, all nine exports, reentrant listener snapshots and the original
MIT declaration contract. Prototype-named reducers and bound action creators
remain own keys instead of inheriting state or invoking prototype setters.
All 78 retained public-API tests pass on Node and Bun; focused regression groups,
the actual DND store, packed CJS/ESM/browser consumers and TypeScript 7 pass.
Built, not yet adopted. See the [contract](packages/vredux/README.md),
[fixture](scripts/redux-conformance/README.md) and
[isolated measurements](packages/vredux/bench/results/README.md). Dispatch to
eight listeners records 110 → 30 ns on Node and 123 → 22 ns on Bun; combining
eight reducers is inconclusive on both. No application frame-rate claim is made.

## vcss-box-model

Independent **css-box-model 1.2.1** geometry for DND18. It preserves all eight
public functions and keeps fractional/negative dimensions and pixel conversion.
Separate default spacing records prevent cross-box mutation; `getBox` reads
computed styles from the owning window. Derived rectangles avoid intermediate
spacing objects. One runtime dependency: `vtiny-invariant`.

All 16 original tests, five focused checks, actual draggable/plain-droppable/
scrollable-droppable outputs and packed npm/Bun/browser/TS7 consumers pass on
Node24 and Bun. Both corrections are reproduced against upstream. See the
[contract](packages/vcss-box-model/README.md) and
[measurements](packages/vcss-box-model/bench/results/README.md). Built, not yet
released or adopted by the application.

## vtiny-invariant

Independent **tiny-invariant 1.3.3** assertion for the CSS box-model caller below
drag-and-drop. It preserves truthiness, lazy diagnostics, production error text,
module-load environment selection and TypeScript narrowing. Six original runtime
cases, four focused groups, the actual css-box-model 1.2.1 caller and packed
npm/Bun/browser/TS7 consumers pass. No upstream runtime defect correction or
whole-application performance improvement is claimed. See the
[measurements](packages/vtiny-invariant/bench/results/README.md).

## vraf-schd

Independent **raf-schd 4.0.3** replacement beneath the frontend drag-and-drop
library. It retains latest-arguments coalescing and cancellation, releases
argument references on completion/cancel, rejects stale canceled callbacks and
recovers from throwing frame providers. All 13 original tests, six focused tests,
the actual DND 18.0.1 scroll listener and packed npm/Bun/browser/TS7 consumers pass.
The package is built but is not yet released or adopted by the application.

[Benchmarks](packages/vraf-schd/bench/results/README.md) measure CPU scheduling
cycles, not browser frame latency. This is a small independent foundation;
no whole-application speedup is claimed.

## vtabbable

An independent implementation of **tabbable 6.5.1** supplies focus candidate and
keyboard tab ordering for Floating UI's interaction layer. It keeps the five
public APIs, display modes, slots and shadow-root traversal. Radio names are
data rather than CSS selectors; form ownership includes associated controls
outside the form. A lookup shared within each traversal avoids repeated group
queries while observing later checked-state changes. Inertness crosses shadow
hosts and assigned slots, and nested first-legend exemptions follow each fieldset.

Ten unchanged upstream unit tests and six focused controls pass on Node 24/Bun,
including Floating UI 0.27.20's actual focus manager. Chrome checks 1,080 fixture
comparisons and six focused cases, with native focus controls for intentional
inert/legend differences. Packed npm/Bun consumers, SSR imports, CJS/ESM and
TypeScript 7 declarations pass. [API and scope](packages/vtabbable/README.md).
[Isolated measurements](packages/vtabbable/bench/results/README.md) use jsdom with fixed visible styles on both runtimes;
they do not establish CSS resolution, browser layout or application latency improvements.
The 120-radio model takes 84%/88% less paired time on Node/Bun; small four-control
forms remain inconclusive. All comparisons are retained.

## vhoist-non-react-statics

An independent **3.3.2** implementation with zero dependencies. It preserves custom
prototype-named statics and resolves inherited descriptors before nonconfigurable
ancestor values can hide child overrides. Traversal is iterative with cycle
rejection; React identity getters are not evaluated. Builtin prototypes and
`$$typeof` are intentionally excluded.

All 12 original tests, seven focused groups and Emotion's actual `withTheme`
caller pass on Node24/Bun. Original recursion overflows at depth12,000 on Node;
Bun's original handles that depth. Packed installs, CJS/ESM, browser bundling and
TypeScript7 consumers pass. [Scope](packages/vhoist-non-react-statics/README.md) and
[isolated measurements](packages/vhoist-non-react-statics/bench/results/README.md)
retain the behavior differences and performance limits.

## vfloating-ui-react

The [Floating UI release](docs/INSTALLATION.md#floating-ui) provides all six
packages through a single top-level URL, with pinned transitive URLs and verified
clean installation. Release availability is separate from application adoption.

Targets **@floating-ui/react 0.27.20** with independent React 19 popover, dropdown
and tooltip interactions on VPM positioning and tabbable. Merged refs finish all
cleanup callbacks even after an error, and modal cleanup restores existing
`aria-hidden` values. Two original-package controls reproduce those faults.

Both runtimes pass 37 unchanged upstream tests plus 18 integration/control scenarios.
Chrome exercises 16 mounted checks, including native mouse-open first selection,
Escape routing with another floating hint and measured centered placement. The
runtime accepts `*-center` as an alias for the canonical centered spelling; a
separate control records current upstream's misalignment for that undeclared
input. The `r2` release includes these corrections. These direct callers belong
to the documentation editor example; MUI/Radix's transitive Floating UI remains.
Packed npm/Bun installs,
CJS/ESM, SSR, browser bundling and TypeScript 7 consumers pass. This is the app-used
subset, with advanced tree, polygon, transition and virtual/grid APIs omitted.
[Scope and evidence](packages/vfloating-ui-react/README.md) and
[isolated CPU measurements](packages/vfloating-ui-react/bench/results/README.md)
state the limits; these results do not establish browser frame-rate gains.

## vfloating-ui-react-dom

An independent implementation of @floating-ui/react-dom 2.1.9 on VPM's DOM,
core and utilities, supporting the React 19 positioning contract. Pending
measurements cannot overwrite newer work after updates, placement changes or
reference switches. Reopening retained elements requests a fresh position;
cyclic middleware records compare safely and DOM instances retain identity.

Fifteen unchanged upstream runtime tests, ten focused VPM probes and three
package groups pass on Node 24 and Bun. Chrome matches 72 mounted app-middleware
cases and verifies subscription cleanup. React 19.1.0 matches the application;
the latest higher-level React caller, 0.27.20, exercises click/role/dismissal.
Packed npm/Bun, CJS/ESM, SSR, browser and TypeScript 7 consumers pass. The
original type fixture retains one identical obsolete DOM expectation on both
implementations. [API, evidence and limits](packages/vfloating-ui-react-dom/README.md).

[Process-isolated measurements](packages/vfloating-ui-react-dom/bench/results/README.md)
cover controlled-platform mounted updates, middleware creation and server
rendering. Bun mounted updates take 9.6% more time (3.93 versus 3.63 µs);
three-middleware creation takes 57.7% more (150 versus 95 ns). All Node
directions and Bun server-rendering directions are inconclusive against controls.
These results do not establish browser or application performance.

## vfloating-ui-dom

Targets **@floating-ui/dom 1.8.0** with independently implemented browser geometry
and update subscriptions on `vfloating-ui-core`/`vfloating-ui-utils`. Subscriptions
own distinct callbacks, cleanup suppresses late observer work and cancels pending
frames/timers, and failed setup releases registered resources. Direct clipping
calls work without private cache setup; inherited platform overrides are retained.

Chrome compares 144 app positioning and 319 geometry/viewport cases and runs six
unchanged upstream tests. Seven Node 24/Bun groups include original/VPM lifecycle
fault controls; packed npm/Bun, browser bundles and TypeScript 7 consumers pass.
[Controlled-DOM measurements](packages/vfloating-ui-dom/bench/results/README.md)
record JavaScript costs, not browser layout, frame rate or application latency.
Bun simulated popover positioning costs 16% more paired time (7.41 vs 6.32 µs);
all other comparisons, including every Node case, are inconclusive. No speedup
is established. [API and limitations](packages/vfloating-ui-dom/README.md).

## vfloating-ui-core

The baseline is **@floating-ui/core 1.8.0**, with `vfloating-ui-utils` as its only
dependency. The independent engine snapshots middleware before awaits, preserves
inherited platform methods and custom overflow hooks, prevents prototype-changing
data keys and bounds resets. Geometry accumulates inline rectangles with loops;
placement ranking avoids temporary sorted candidate lists. All exported middleware
is supported, including the app's popover, tooltip and dropdown configurations.

Verification includes 624 differential scenarios, 27 unchanged upstream tests,
144 Chrome cases with DOM 1.8.0, and packed npm/Bun/TypeScript 7 consumers. These
checks target positioning contracts; they do not certify every React interaction.
All eight workload comparisons are inconclusive against identical-source controls
on both runtimes in the recorded benchmarks.
See [API and boundaries](packages/vfloating-ui-core/README.md) and
[isolated measurements](packages/vfloating-ui-core/bench/results/README.md).

## vfloating-ui-utils

The baseline is **@floating-ui/utils 0.2.12**. Both helper entry points are
independently implemented with no dependencies. Placement results cannot poison
future calls, ancestry traversal is iterative, and DOM predicates handle foreign
realms without requiring every DOM constructor on the global object. The 0.2.12
padding contract is retained. Twenty-one unchanged upstream tests and 24 real
Chrome positioning cases exercise core 1.7.5/dom 1.7.6 with only utils replaced.
Packed npm/Bun consumers and TypeScript 7 declarations are checked separately.
The isolated Node run supports 41% less time for RTL alignment sides and 62% less
for unaligned fallback placements. Expanded placement lists cost 40/34 ns more
on Node/Bun (20%/24% paired changes); Bun alignment extraction costs 8 ns more
(34%). Other directions remain inconclusive. These are helper CPU costs, not
browser frame-rate measurements.
See [API and scope](packages/vfloating-ui-utils/README.md) and
[isolated measurements](packages/vfloating-ui-utils/bench/results/README.md).

## Emotion

`vemotion-hash`, `vemotion-memoize`, `vemotion-unitless`,
`vemotion-weak-memoize`, `vemotion-sheet` and `vemotion-utils` target
@emotion/hash 0.9.2, @emotion/memoize 0.9.0, @emotion/unitless 0.10.0,
@emotion/weak-memoize 0.4.0, @emotion/sheet 1.4.0 and @emotion/utils 1.4.2,
checked November 1, 2026. The current complete-stack fixture runs 423 tests:
React 16 development has 413 passing tests, two documented Babel-plugin
differences and eight skipped; React 18 has 416 passing, the same two differences
and five skipped. Production runs five tests and skips 418. The
[conformance record](scripts/emotion-conformance/README.md) identifies the
configuration and snapshots. Passing tests establish behavior, not implementation
provenance. The sheet keeps the
original's public fields, which MUI's `StyledEngineProvider` relies on when it
subclasses `StyleSheet`.

@emotion/hash keeps only the low byte of each UTF-16 code unit, so two styles
differing by characters whose code units share it (`content: "中"` and
`content: "伭"`) get the same class name, and the second component renders
with the first's styles. vemotion-hash hashes UTF-8 bytes, identical for ASCII,
without needing `TextEncoder` (absent in jsdom). @emotion/unitless lacks
`gridArea` and `lineClamp`, so `gridArea: 2` became `grid-area:2px`; memoize
recomputed `undefined` results; and @emotion/utils's declarations import
`@emotion/sheet`, which it does not depend on, so they fail to compile when it
is installed on its own (vemotion-utils depends on vemotion-sheet). Four
regression cases reproduce these with the originals.

`vemotion-serialize` targets @emotion/serialize 1.3.3. It decided units with the
key as written, so unitless properties in kebab-case (`'font-weight': 600`,
`'line-height': 1.5`) got `px` in production; it counted an array as fallback
values only when the first was a string, so `width: [100, '50%']` became the
block `width{100;50%;}`; and it took any key whose second character is `-` for
a custom property. These are fixed (two more regression cases). Over 20,000
generated style arguments the rest of its output, messages and errors are
identical to the original's in development and production.

`vemotion-is-prop-valid` targets @emotion/is-prop-valid 1.4.0 and forwards 17
current HTML and SVG attributes the original rejected, so styled elements
dropped them: invoker commands (`command`, `commandFor`), `closedBy`, shadow
parts, declarative shadow roots, `<link>` image candidates, `noModule`,
`blocking` and React 19's `precedence`. `vemotion-use-insertion-effect-with-fallbacks`
keeps the original's behavior; Emotion's suite now also runs under React 18,
as upstream's `test:react18` does, where `useInsertionEffect` is used.

`vemotion-cache` targets @emotion/cache 11.14.0 on vstylis. Its prefixer, a
copy of stylis 4.0.13's in the original, selected properties by the same hash,
so `flex-wrap` (in MUI's grid and stack styles) gained `-webkit-box-flex-wrap`
and `color-scheme` gained `-webkit-print-color-scheme`; it gave IE
`-ms-flex-item-align:flex-start`, and dropped `-ms-flex-pack` for
`justify-content: space-between`. Properties are now selected by name with
Emotion's rule set. Over 10,000 generated styles, with the default prefixer,
without plugins, and in VentiMath's own configurations (stylis-plugin-rtl and
its `@layer mui` plugin), its CSS and inserted state otherwise match the
original running on stylis 4.4.0 in development and production, on Node 24
and Bun. The cache factory, compiler storage and hydration now use a
source-informed redesign: browser insertions retain their own destination,
hydration uses the container document, compiled keys include full CSS and
custom-plugin results stay with their cache. Compiled storage is bounded to
1,024 entries per map. Development diagnostic text matches, with repetitions
across isolated caches reported separately. Seven focused regression tests
and the complete Emotion/MUI fixture cover this change. Server microbenchmarks
and full-stack styled measurements use the isolated-process harness.

`vemotion-react` now replaces the former close translations of Global,
CSS-prop insertion, context and theming with component-owned cache/theme state,
a GlobalSheet lifecycle and shared StyleBatch rendering plans. This is a
source-informed redesign, with attribution retained. Independent mounts no
longer share a function theme result, iframe hydration uses the container's
document, and class arrays use bounded-call-stack traversal with cycle errors.
The actual MUI/React 19 caller still produces identical markup and CSS.
Without the `macro` entry it no longer depends at run time on the Babel plugin
(and through it babel-plugin-macros, cosmiconfig and @babel/runtime);
hoist-non-react-statics is a small internal function. Applications alias the
`@emotion/*` names to VPM's packages in the bundler and TypeScript
configuration, so that MUI and the application share one instance (React
contexts). Its declarations build on `React.JSX` and compile in a TSX
application with React 18.3 and 19 types.

`vemotion-styled` targets @emotion/styled 11.14.1. Its earlier close translation
of upstream `createStyled` has been replaced by a source-informed component
definition and shared rendering pipeline. MUI's mutable `__emotion_styles`
facade, public declarations and diagnostic wording retain the upstream
contract. Ten caller renders using MUI system 7.2.0 and React 19.1.0 produce
identical HTML/CSS on Node 24 and Bun. Its
[process-isolated measurements](packages/vemotion-styled/bench/results/README.md)
cover complete-stack construction and server rendering. The original read the theme
context only when a component's `theme` prop was null, so a component whose
`theme` prop came and went called a different number of hooks, which React
reports in development (reproduced with React 16.14); vemotion-styled reads it
on every render. The complete development fixture has 413 passing assertions
under React 16 and 416 under React 18, plus two existing Babel-plugin
differences. The production configuration runs only five assertions; it should
not be described as providing the same coverage as development.

`vemotion-babel-plugin` targets @emotion/babel-plugin 11.13.5 with its options
and output, target class names included. The original minifies with stylis
4.2.0, which drops the space a comment separates two words with
(`border: 1px /* thin */ solid red` became `border:1pxsolid red`); VPM's
minifies with vstylis. Source maps, added imports and package roots are the
plugin's own code, and there are no macros: 3 dependencies instead of 11. The
plugin's own 130 tests pass, except two pinned by name (a fixture importing the
`@emotion/react/macro` entry, and the snapshot recording the dropped space),
and Emotion's runtime suite passes with its test files compiled by it.

See the [conformance record](scripts/emotion-conformance/README.md).

## vstylis

Target **stylis 4.4.0**, checked November 1, 2026. Written for VPM to stylis's
API, element tree and output, with stylis's tests and a differential comparison
as the evidence: vstylis passes all 113 upstream tests, and its element trees
and `stringify`, `prefixer`, `rulesheet` and `namespace` output are identical
to stylis 4.4.0's, with the changes below applied to stylis's sources, over 12
stylesheets and 20,000 generated nested inputs.

stylis's prefixer selects properties by a hash of the name's length and first
four characters, so properties sharing a hash with a prefixed one get invented
declarations: `flex-wrap: wrap` gains `-webkit-box-flex-wrap`,
`-webkit-flex-wrap` and `-ms-flex-wrap`, `grid-gap` gains `-ms-grid-gap`,
`scroll-padding-top` gains `scroll-snap-padding-top`, and `grid-auto-rows`
beside `grid-row-end: 3` gains `-ms-grid-row-span: -97`. vstylis selects
properties by name. IE grid spans now pair lines of the same axis,
`mask-composite: subtract` is converted for `-webkit-`, a declaration's property
ends at its first colon, and a comment at the end of the input keeps its text.
The original and vstylis now both scope `a:not([href])` as
`a.scope:not([href])` on Node 24 and Bun 1.5.0. Earlier Bun versions added
a second `.scope` with the original. The selected-library
recording establishes 12.4% lower Node component-style time; Bootstrap and
both Bun cases remain inconclusive. Five regression cases, a namespace comparison and eight focused tests cover the changes.

See the [package contract](packages/vstylis/README.md) and the
[conformance record](scripts/stylis-conformance/README.md).

## vtanstack-query-core and vtanstack-react-query

The retained builds have been replaced with independent implementations of the
APIs VentiMath uses, compared with **5.105.3**: query caching and invalidation,
request deduplication/cancellation/retries, mutations and optimistic context,
and React's provider/query/mutation hooks. Long collection and polling delays
remain bounded timer chains, and core declarations compile without DOM types.

The contract excludes infinite and streamed queries, hydration, persistence and
suspense. The old 1,608/609-test full-suite claims belonged to the copied builds;
the rewrite has focused tests and mounted application comparisons on Node 24 and
Bun. The current baseline also checks static-query recovery, own-key shallow
equality, shared request errors and offline mutation recovery. The release pins
both archives to immutable public URLs, and clean npm/Bun consumers keep the
original import name so React Devtools shares the application provider.
Revision `tanstack-5.105.3-r2` routes React query and mutation notifications
through the scheduler, fixing async retry transitions without delaying cache
writes. Regression checks cover partial results, empty catalogs and mutation
refreshes on React 19.1.0 and 19.2.4. TypeScript 7 and a Chrome production bundle
are checked separately. This change does not deploy the replacements to VentiMath.

Source now predicts first-commit retry/loading state before React effects,
removing the old-error commit on failed remounts and enabled toggles. Explicit
refetch remains correct, and retry-disabled/offline/cached states are preserved.
Paired first-commit and Chrome checks pass; published r2 does not contain this
followup. Revision `tanstack-5.105.3-r3` packages it with verified public install
URLs. VentiMath main adopted r2 in `ab3d22a2`; a consumer update is still needed.

See the [core](packages/vtanstack-query-core/README.md) and
[React](packages/vtanstack-react-query/README.md) contracts, the
[comparison record](scripts/tanstack-query-conformance/README.md), and
[isolated measurements](packages/vtanstack-query-core/bench/results/README.md).

## vfullcalendar-react

Independently implements the **FullCalendar 7.1.3 APIs VentiMath uses**: month,
week/day views, navigation, React event content, selection, drag/resize, editing,
filtering, overflow and the classic theme hooks. Runtime, styles and declarations
are new code. Copied renderer chunks, unused plugin/view internals and extra theme
packs no longer ship. Full upstream API parity is explicitly excluded.

The two VPM dependencies retain corrected named-zone conversion and fragment-safe
JSON feeds. `setDates` preserves an omitted `allDay`; obsolete asynchronous feeds
cannot overwrite a newer range. Browser checks exercise actual pointer editing,
spanning/overlapping event layout, responsive overflow and theme changes. Eleven
focused mounted cases and six app-shaped original/VPM comparisons pass on Node
24 and Bun. The actual app source and public consumers pass TypeScript 7.

The r2 app-shaped JS entry measured 37,955 bytes minified / 13,025 gzipped versus
295,869 / 82,453 upstream, excluding React and CSS. This is an 84% gzip reduction
for a deliberately smaller scope. Timing results and their control noise are
reported separately; bundle reduction does not prove equivalent timing gains.

The earlier fork's 27-test/1,542-spec parity results are historical evidence,
not current claims. The original React suite remains a control; the independent
renderer uses the documented application-scope verification gates.

VentiMath currently adopts the older `calendar-7.1.3` artifacts. The independent
renderer is a separate `calendar-7.1.3-r5` update. R4 fixes clipped hour labels,
cross-row drag dates/durations and exact instants during DST repeated hours. Seven
new exact-instant cases pass upstream/VPM; nine pointer transition cases and
zero-movement preservation pass VPM. Native Chrome and the release-archive checker
exercise the corrections. Apps that persist a required end timestamp should
pass `forceEventDuration`. R5 adds visible positive repeated-hour blocks and
exact elapsed-hour defaults, verified by ten additional upstream/VPM mounted
cases and native Chrome bounds/click checks. All-day defaults remain calendar
days. The r2 size/timing evidence predates these corrections. See the
[package contract](packages/vfullcalendar-react/README.md),
[conformance record](scripts/fullcalendar-react-conformance/README.md),
[measurements](packages/vfullcalendar-react/bench/results/README.md) and
[adoption evidence](docs/ADOPTION.md).

## vfullcalendar-core

Independently implements **@fullcalendar/core 7.1.3**, checked November 1, 2026. In FullCalendar
7 the connectors are self-contained, and `@fullcalendar/core` keeps only the
option interfaces they extend through `declare module` and the JSON feed request
(`requestJson`, `JsonRequestError`, `identity`); `@fullcalendar/react` 7.1.3
bundles its own copy of the request. VPM independently implements the request
pipeline and option contracts; [PROVENANCE.json](packages/vfullcalendar-core/PROVENANCE.json)
records the contract baseline and implementation approach.

A JSON feed URL with a `#fragment` had its parameters appended after the
fragment, which fetch never sends, so the server received no `start` or `end`;
the query now goes ahead of the fragment, without a dangling `?` or `&`. The
declarations named the DOM's `Response` and failed to compile without DOM or
Node types; they now use the runtime's fetch `Response` with a structural
fallback. Importing the entry no longer prints a console message, which the
package's own `sideEffects: false` made bundler-dependent. The two peers, which
neither entry imports, are removed.

Eleven feed calls and a refused connection give identical requests and results
through the original, React's copy and VPM, apart from the URL changes; three
regression cases and five focused tests cover the changes.

See the [package contract](packages/vfullcalendar-core/README.md) and
[conformance record](scripts/fullcalendar-core-conformance/README.md).

The former adapted runtime and declarations are replaced with an independent
request pipeline and option contracts. Fragments are stripped before transport,
including on Bun 1.4.0, whose fetch forwarded them in the recorded control.

## vfull-ui-headless-calendar

Targets **@full-ui/headless-calendar 7.1.3**. The adapted runtime bundle is
replaced with independent modules for markers, durations, ranges, date
environments and formatting. The independent VPM Intl time-zone layer is
retained; public type contracts remain attributed to upstream, with corrected
nullable results. All named runtime exports remain available.

Duration parsing rejects trailing junk and nonfinite values. Range inversion
clips to the visible window and preserves caller order; epoch zero is a valid
range boundary. Formatter caches observe changes to reused contexts. Earlier
corrections remain: no temporal-polyfill dependency, accurate IANA transitions,
years 0–99, local milliseconds and offset rounding without `:60`.

Validation includes 75 upstream formatting tests, 107,500 deterministic
arithmetic/parsing comparisons per runtime, focused regressions, the IANA
transition sweep, and the mounted/browser calendar caller suites. Current
measurements use isolated Node 24 and Bun processes; older same-process timing
claims are superseded. Named-zone operations improve on Node; local conversion
costs 5.3% more. Bun retains a 9.9% named-wall conversion cost and a 6.9%
formatting cost; its local and UTC differences are inconclusive.

See the [package contract](packages/vfull-ui-headless-calendar/README.md),
[provenance](packages/vfull-ui-headless-calendar/PROVENANCE.json),
[conformance record](scripts/headless-calendar-conformance/README.md) and
[measurements](packages/vfull-ui-headless-calendar/bench/results/README.md).

## vfirebase-functions

**7.4.0 is independently implemented for the VentiMath-used surface:** HTTP and
callable handlers, structured logging, initialization, parameters/secrets,
schedules, task queues, Firestore triggers and CLI discovery. Unused provider
implementations and exports are removed. Upstream declaration files and generated
Firestore protocol code remain attributed artifacts; Admin/Firestore clients are
separate dependencies. This is not a full Firebase SDK replacement.
[Provenance](packages/vfirebase-functions/PROVENANCE.json) records this boundary.

The task adapter shares deployment/invocation infrastructure and preserves the
Discord deadline's invoker configuration, retry policy and concurrency limit.
Cloud Run/Functions IAM authenticates incoming production task requests; the SDK
adapter decodes the platform token to expose claims. It must not be exposed as
an unauthenticated endpoint. Invalid requests and handler failures retain the
upstream HTTP error/retry behavior.

Parameter specs preserve frozen validation options, escape CEL string literals,
and prevent interpolation placeholders from colliding with literal data. Ordered
List comparisons are rejected consistently. Option copying safely preserves
prototype-named own properties; malformed debug records disable features rather
than throwing or enabling inherited names. CJS/ESM share the completed runtime.
Incoming HTTP request types match server methods, URLs, headers and ordinary
route parameters used by the app.

Earlier corrections remain: structured logging preserves null-prototype objects
and bounds cycles; concurrent initialization shares one run and retries failures;
manifest serialization preserves input; callable data preserves own keys and
handles deep data; streaming cleans up on disconnect; Firestore changed events
decode once; field-mask changes accumulate; secret JSON errors omit credentials;
trace IDs retain integer precision; discovery rejects cycles and collisions.

The same **351 original application-contract assertions** run against both
implementations. Node's original passes 351; VPM retains four exact span-ID
corrections. Bun has the same additional 25 console-capture differences on both
sides. Forty-nine focused tests and ten caller invocations cover transport,
metadata, errors, secrets, events and deployment. Clean npm/Bun archives and
TypeScript 7 pass. A read-only app snapshot at `7a8aad2c` has the same 18 diagnostic
locations with both declarations; four existing mock-request errors name different
Express fields. Missing image dependencies prevent a clean app-build claim.

Task declaration costs 20% / 42.6% more on Node/Bun, and the initialized local
task adapter costs 27.3% / 39.3% more (about 0.4 μs additional CPU per operation).
Non-mutating parameter specifications add 32 / 118 ns. Changed-document
materialization improves 51.6% / 44%; existing callable/deployment regressions
remain visible in the report. These are local CPU measurements, not network
latency or production throughput claims.

Fresh isolated Node 24/Bun measurements cover all nineteen cases, including task
queue declaration/invocation and parameter specifications. All samples and
identical-code controls are retained; performance costs are documented alongside
gains. Built, not released or adopted. See the
[package contract](packages/vfirebase-functions/README.md),
[conformance record](scripts/firebase-functions-conformance/README.md) and
[measurements](packages/vfirebase-functions/bench/results/README.md).

## vfirebase-admin

Targets **firebase-admin 14.5.0**, checked October 31, 2026. The app registry,
service lifecycle, token lease, option snapshots, credential adapters, Auth response records,
user-management plans, token policy, key caches, signature adaptation, Auth
request dispatch, HTTP/1 and HTTP/2 request plans, HTTP/2 session ownership, retry policy and authorization
headers, JSON/text response projection, Firestore client configuration/registry
and Storage contexts, plus Messaging send plans and batch/project lifecycles,
have source-informed VPM implementations. Multipart/raw-HTTP helpers, other service APIs and Google Auth
remain upstream-derived.
[PROVENANCE.json](packages/vfirebase-admin/PROVENANCE.json) records that boundary.
Realtime Database and multipart parsing are omitted; app-option equality is
internal, leaving three direct and two optional dependencies.

Registries require the exact app instance. A closing app cannot create services;
concurrent deletion shares cleanup and visits all services even after a failure.
Token refreshes share a pending acquisition even when forced, recover after
synchronous provider errors and reject invalid expiry without printing tokens.
Iterative option snapshots avoid prototype setters, detach null-prototype
records, support deep values and reject cycles explicitly.

Messaging's send APIs capture JSON-shaped payloads before project discovery,
including records with own constructor/prototype-named keys or null prototypes.
Sparse batch slots yield ordered validation failures. Project discovery shares
pending work and recovers from failure; encoded identifiers cannot change the
resource path. Batch sessions open only when discovery succeeds and at least one
message validates, and close after all results settle. Twenty-four normal
original/VPM outcomes, 511 unchanged Messaging tests and real local FCM exchanges
cover this orchestration. Response dispatch and error decoding are independently
implemented: HTTP 200 error bodies or missing message names cannot count as
successful batch deliveries, and malformed/prototype-named errors retain Firebase
error context. Seventy-two normal projections and real HTTP/1+HTTP/2 send/topic batches
verify error codes, ordering and counts. Messaging schema validation now uses an independent deferred normalization plan:
all branches validate before any wire conversion. Nonfinite durations, invalid
Dates, incorrect option types and conflicting SDK/wire aliases reject with SDK
errors. All 171 original validation tests pass on Node and Bun; focused controls
cover malformed values and the actual reminder multicast shape. Messaging runtime
logic is now fully independent, including service entry points, image URL policy,
v1/legacy topic operations and app-deletion cleanup. Topic input and transport
are captured before asynchronous work, identifiers are encoded, and discovery
precedes session allocation. Up to 1,000 recipients run through a 100-worker
queue with ordered outcomes. Public message schemas and diagnostic tables retain
attribution; shared SDK authentication/HTTP dependencies remain separately tracked.
Current send/topic timings, including regressions, are
[recorded separately](packages/vfirebase-admin/bench/messaging-results/README.md).

Credential documents preserve the validated identity through first use, including
frozen objects and files. Factories observe file rotation, honor HTTP agent
identity and limit certificate/refresh caches to 64 entries per agent and kind.
JSON auth clients receive their configured agent. Client discovery and token
acquisition share pending work; token results omit refresh credentials, and
malformed JSON errors omit credential excerpts. Two local OAuth request controls
verify the signed JWT, refresh-token body and actual agent calls on both runtimes.

Auth records project user/provider/timestamp/MFA fields explicitly. Serialization
preserves own `__proto__` and `constructor` claim keys without prototype writes
or claim aliases. The iterative snapshot walker handles deep records and rejects
cycles; TOTP serialization detaches nested output. The unchanged record tests
and 160 generated response comparisons cover the existing public fields.

User-management plans own update inputs and deletion batches. Caller mutations
cannot change completed deletion counts; sparse lists reject unsent UIDs and
invalid or duplicate response indices cannot produce impossible totals. Update
normalization handles frozen structural inputs and own prototype-named keys
without modifying caller data or prototypes. Provider linking also validates
unlink lists. Local HTTP controls compare normal and partial-failure requests
and reproduce the original defects. Endpoint schemas and MFA conversion remain retained; transport status is
recorded below.

Token-kind policy separates blocking events from ID/session tokens: only blocking
events may omit their subject. Malformed claim shapes return Auth errors;
revocation captures the authentication time before asynchronous lookup and rejects
nonnumeric comparison inputs. Twelve locally signed outcomes match upstream,
including actual RSA verification and normal revocation. Controls reproduce the
original edge cases without live credentials or a claim of signature forgery.
The unchanged 228 upstream verification tests also pass.

Signing-key caches own immutable snapshots and pending refreshes. Quoted,
case-insensitive and malformed freshness directives are handled explicitly;
response age and no-cache/no-store prevent stale reuse. Noncacheable snapshots
are not retained, and prototype-named JWKS IDs remain data. No-key-ID verification
fetches once, stops at the first valid key and applies the same RS256/ES256
allowlist. Real HTTP and signed-token controls reproduce the original behavior;
110 unchanged upstream JWT/key-fetch tests pass.

Auth requests snapshot JSON-shaped input before asynchronous project discovery,
own their headers and encode resource names separately from endpoint templates.
Malformed names cannot change the URL path/query structure; dot segments and
invalid Unicode are rejected. Concurrent project discovery shares work and can
retry after failure. Non-JSON responses, non-string error codes and prototype-named
unknown codes return Auth errors with response context. The 296 unchanged upstream
request-handler tests and real local HTTP controls verify the boundary; the generic
endpoint schemas remain retained.

HTTP/1 request plans capture wire bytes once for retries. Explicit content types
survive header casing, and completed errors preserve connection reuse. Truncated
responses and malformed gzip settle as errors rather than leaving pending promises;
failed streams are destroyed and buffered chunks released. Case-insensitive
coding and Brotli are supported. JSON/text response projection has its own implementation. Actual local HTTP controls
verify the changes on Node and Bun.

While public keys are missing or expired, upstream starts one key request per
concurrent token verification (ID tokens and session cookies, App Check and
phone-number verification); here concurrent callers share the request. Upstream
sends FCM's HTTP/2 requests with `:scheme: https:`, which RFC 9113 forbids and
Node's HTTP/2 server rejects; here it is `https`. Signature verification and
decoding use `vjsonwebtoken`. Earlier Node 22 and same-process timing claims
are historical; current comparisons use isolated Node 24 and Bun workers with
identical-source controls. They cover CPU work and synthetic credential
providers; two full ID-token cases include claim checks and real signatures,
with one synthetic revocation lookup. Network and key fetching are excluded. Public
declarations need no ambient Node types.

The original passes its **6,146 unit tests**. VPM runs the 6,062 that do not
need the Realtime Database client; all pass except 46 that assert the `https:`
scheme or multipart parsing, each required to fail on exactly that. VentiMath's
Admin calls (`verifyIdToken` with revocation checks, `getUser`, `updateUser`,
`revokeRefreshTokens`, `deleteUsers`, a Firestore scenario, Storage `save`,
`exists`, `delete` and signed URLs, and `sendEachForMulticast`) produce
identical requests and results against local servers. Existing regression probes,
isolated app-lifecycle, user-record, user-operation, token-policy, key/cache and
request-dispatch, HTTP lifecycle and retry/authorization controls, HTTP/2 wire/session controls and twenty focused tests cover the changes.

See the [package contract](packages/vfirebase-admin/README.md),
[conformance record](scripts/firebase-admin-conformance/README.md) and
[measurements](packages/vfirebase-admin/bench/results/README.md). The saved recordings precede the Storage hash-stream
URL-signing, save, upload-stream and multipart rewrites and are historical for those transitive components. Earlier
signing/checksum samples remain in the [historical Storage report](packages/vgoogle-cloud-storage/bench/results/README.md); current uploads are in the [multipart report](packages/vgoogle-cloud-storage/bench/multipart-results/README.md).

The HTTP/1 and HTTP/2 clients now share an independently implemented retry
policy. It owns validated settings and arrays, parses complete Retry-After
values, treats HTTP dates as UTC, honors explicit zero delays, rejects invalid
limits and splits long native timer waits. Normal upstream retry behavior and
actual request callers remain verified; focused controls reproduce each fixed
boundary. JSON/text response projection has an independent implementation.

One independent authorization adapter now serves HTTP/1 and HTTP/2. It captures
transport options and header values before token acquisition, canonicalizes
protected headers and checks app lifetime after acquisition. Header casing can
no longer let stale caller Authorization override the acquired bearer token or
replace explicit quota/metrics values. Original controls reproduce the old wire
behavior; the operation builders remain responsible for request body ownership.

HTTP/2 requests now share captured URL/header/body plans and the independent retry
policy. Control pseudo-headers cannot override request identity; mixed-case content
types do not produce duplicate fields. No-header closure, aborted/error streams
and invalid compressed bodies settle normally. Wire lengths are verified even on
Bun, with HEAD/304 representation lengths treated separately. Failures destroy
only their stream; native connection errors can still close a batch session.
Actual Node-server controls run with both client runtimes. The 88 unchanged
upstream HTTP/2 tests retain their exact existing differences; wire controls
check the fields hidden by their early scheme assertions. Session generations independently own diagnostics and close state; old events
cannot contaminate a new batch, returned arrays are detached, destroyed sessions
are recreated and failed creation allows retry.

JSON/text response projection captures the raw body once, owns header records
and array values, and keeps parse state private. Text and JSON cannot reflect
different reads, and public-property mutation cannot turn malformed text into
valid JSON. Normal scalar values, parsed-object identity, raw text and diagnostic
causes remain compatible. Native error construction preserves subclasses on Node
24 and Bun. Twenty-four original/VPM outcomes, including actual HTTP requests,
match on both runtimes. Multipart and raw-HTTP helpers remain retained.

Firestore client initialization now uses one owned database record containing the
client and captured settings. Mutating an earlier settings object cannot disguise
a conflicting `preferRest` value. Project and credential come from one app-options
snapshot; settings getters are read once. Failed construction is not cached.
Entry-point export routing and underlying Google Cloud Firestore operations
remain retained and tracked separately.

Storage has an independent app/client facade and configuration projection.
Explicit ADC projects are honored; project and credential share one options
snapshot. Emulator configuration is per client, with stable Firebase download-URL
routing and a lifetime check for named buckets. One unchanged upstream assertion
that requires global environment mutation is now an exact intentional difference,
verified by two real servers. Underlying Storage operations remain separately
tracked; its own endpoint resolver is independently implemented.

## vgoogle-cloud-firestore

Independently implements **@google-cloud/firestore 9.4.0** APIs used by VentiMath,
checked November 3, 2026. The copied SDK runtime, unused pipelines and duplicate
protocol tree are removed. Five VPM packages supply transport, authentication,
wire definitions, equality and tracing; import does not load the transport stack.
Public declarations are independently maintained and require no ambient Node types.

The application contract covers documents/collections/groups, converters, values,
composite filters, projections, cursors, vector search, aggregations, streams,
listeners, writes/transforms, batches, transactions, BulkWriter and recursive deletion.
Recursive deletion includes missing parent documents and deletes descendants first.
Enterprise BSON/pipelines, bundles, partitioning, explain/profile APIs and custom
BulkWriter throttling are outside the supported application scope. Firebase Admin's
unused bundle/partition re-exports are removed accordingly.

Queued writes and query arguments cannot be changed through their original inputs.
Own-key maps preserve prototype-shaped field names. Invalid/overlapping writes
reject atomically; two ambiguous delete/merge combinations accepted by upstream now
follow the rejection required by its own cross-SDK fixtures. Zero vector thresholds
are preserved. Transactions cannot commit after a swallowed failed read; retries
use fresh write sets. Streams cancel promptly, closed clients reject, and cleanup
failures do not mask completed results. Functions snapshots preserve decoded int64
values, timestamp precision and independent byte storage. Listeners use persistent
snapshots and resume only after a consistent published read time.

**213 retained cross-SDK write/query fixtures, 14 Listen fixtures and 36 focused
tests** pass on Node 24 and Bun. Direct and Firebase Admin controls produce identical
25 local wire requests and 23 results. Real REST and reconnect tests, OpenTelemetry
SDK 3 integration, clean npm/Bun archives and TypeScript 7 declarations also pass.
The complete workspace checks pass; Firebase Admin's 1,801 selected original tests
retain their existing exact exceptions. A detached app type comparison adds no
diagnostic locations to its 18 existing diagnostics. This is not app adoption or
live-cloud validation. The original SDK's 1,009 active tests still run as an upstream
control; that number is not claimed as replacement coverage.

Snapshot materialization copies known Firestore Value containers directly,
while preserving owned bytes, nested maps/arrays, decoded int64 values, timestamp
precision and unknown wire fields. Decoding dispatches on the single wire tag,
with the existing priority rules retained for multi-tag values. Hot field loops
inline the prototype-collision guard; inherited setters and prototype-shaped keys
remain safe. Resource paths are scanned without split/filter/join arrays, and
timestamps retain full validation with fixed-width formatting. Returned data
remains independently decoded; there is no mutable decoded-data cache.

The nine-case isolated suite records the original snapshot-creation/decoding
fixture at 7.4 → 6.4 microseconds on Node (13% less time). Bun records
3.9 → 4.0 microseconds (+2.3%); that difference reverses across process pairs and
does not clear the 2.6% control spread. This path still copies caller-owned
protocol data, unlike upstream's retained references.

Protobuf-decoded snapshots with exact int64 values take 41%/47% less time on
Node/Bun; fresh data from retained snapshots takes 58%/48% less. Encoding,
compiled writes, query construction and independent equality also improve beyond
the controls on both runtimes. Short timestamp operations take 17% less time on
Node; Bun's short case is inconclusive. Mixed signed timestamps and fractions
take 28%/38% less time on Node/Bun. All nine Node cases and seven Bun cases improve
beyond controls; two Bun directions remain unestablished. No measured regression
clears the controls in this recording. All raw samples, including outliers, are
retained. These are local CPU measurements, not application or network latency
claims; earlier recordings remain in repository history.

See the [package contract](packages/vgoogle-cloud-firestore/README.md),
[conformance record](scripts/firestore-conformance/README.md),
[provenance](packages/vgoogle-cloud-firestore/PROVENANCE.json) and
[isolated measurements](packages/vgoogle-cloud-firestore/bench/results/README.md).

## vgoogle-cloud-firestore-api

Targets **@google-cloud/firestore-api 0.7.1**, checked October 31, 2026: the
generated `FirestoreClient` (17 RPCs) and `FirestoreAdminClient` (32 RPCs, 10
long-running) with their options, overloads, routing headers, retry
configuration, path helpers, operations helpers, `protos` namespace and export
paths. Upstream generates one copy of each wrapper per method (about 4,400
lines); here a data table drives one shared implementation, and the declarations
are generated from that table and the proto JSON.

Upstream loads 346 modules at import, including its gax stack and the 1.3 MB
static `protos` module; this package loads three, and gax only when a client is
constructed. Upstream hashes the 300 KB proto JSON on every construction and
parses it on every error that carries details; both are cached here. Routing
headers go into a copy of the caller's options instead of the options object
itself, and a routed field under a missing parent message no longer throws
synchronously. A failed stub no longer also raises an unhandled rejection, and
`close()` waits for its locations and operations clients. A server stream
opened on a closing client fails at once instead of after about seven seconds
of no-response retries. Operations helpers accept a missing request, and path
builders name a missing argument. Status
details are decoded for long-running and paged calls as well as unary calls,
and undecodable details are kept.

**320 unchanged generated unit tests** pass on Node and Bun for both the original
and VPM. A local gRPC server receives identical requests, routing and client
headers (31 requests over 24 RPCs) and returns identical results (25 call
outcomes) from both libraries, covering unary, paged, server-streaming,
bidirectional, long-running, regex-routed and error calls. Nine regression
cases reproduce each behavioral change with the original. Ten focused tests cover lazy
loading, entry points, headers, closed clients, failures, operations, status
details and paths.

Constructing a client takes **65-80% less time** on both runtimes, and decoding
an error's status details about **99.5% less**. Import takes about 2 ms instead
of about 270 ms; import plus the first client is about 20% faster. Per-call
overhead goes through the same gax call path and shows no established
difference.

See the [package contract](packages/vgoogle-cloud-firestore-api/README.md),
[conformance record](scripts/firestore-api-conformance/README.md) and
[measurements](packages/vgoogle-cloud-firestore-api/bench/results/README.md).

## vfunctional-red-black-tree

**Runtime dependency eliminated.** Firestore owns an independent persistent AVL
index for document ordering and change ranks. Updates copy O(log n) nodes and
preserve earlier roots. All 61 active upstream Watch/comparator tests pass on
Node24/Bun with the original single skip; actual Listen streams verify both sort
directions, path ties, reorder/insert/delete, reset and lazily retained snapshots.
No general tree runtime is loaded. The rest of Firestore remains upstream-derived.
See [current index measurements](packages/vgoogle-cloud-firestore/bench/snapshot-results/README.md).

The following evidence describes the retained upstream-derived general tree and
its historical controls. It is not an independent rewrite or the current VPM
Firestore index.


Targets **functional-red-black-tree 1.0.1**, checked October 31, 2026. No runtime
dependencies. Upstream Firestore 9.4.0 uses this persistent tree for listeners.
The path-copying insert and removal, node layout and property enumerability are
retained, so earlier tree versions keep their contents and code inspecting nodes
still works. `at()` returns an invalid iterator for an empty tree, where upstream
throws, and for indexes that are not in-range integers, where upstream maps `NaN`
to the first entry. A non-function comparator fails at construction instead of on
the second insert. Traversals are iterative, and bounded `forEach` prunes subtrees.

**25,663 unchanged upstream assertions** in its 9 tape tests pass on Node and Bun,
including internal red-black invariant checks. Nine focused tests cover persistence
across 2,000 generated operations, 3,000 operations matching the original node
layout exactly, iterators, bounds, the fixes and enumerability. An actual Firestore
9.4.0 `onSnapshot` query over a local gRPC Listen stream produces the same ordering,
change indexes and retained snapshot with either tree.

The selected-library recording establishes 21% lower Node key-traversal time
and 18.2% lower Node range-traversal time. Other Node cases and all Bun cases,
including Firestore Watch, remain inconclusive. Raw samples and controls retain
the slower observations; inconclusive results do not establish parity. These are tree
CPU measurements, not listener latency.

See the [package contract](packages/vfunctional-red-black-tree/README.md),
[conformance record](scripts/rbtree-conformance/README.md) and
[paired measurements](packages/vfunctional-red-black-tree/bench/results/README.md).

## vfast-deep-equal

Targets **fast-deep-equal 3.1.3**, checked October 30, 2026. No runtime dependencies.
All entry points support Map/Set, typed arrays and binary buffers; React variants
retain the owner-cycle skip. Buffer comparisons preserve bytes lost by UTF-8
conversion, DataView comparisons terminate and respect offsets, null-prototype
records work, non-callable conversion fields compare as data, and arrays require
an array on both sides. Promise and weak collections require identity. Ordinary
cyclic graphs and unlisted exotic objects remain outside the supported contract.

**626 unchanged upstream tests** pass on Node 24 and Bun, including React rendering
controls. Fifteen focused tests include 2,000 deterministic JSON-pair comparisons.
Actual Firestore 9.4.0 document/query/filter/array-transform/aggregate comparisons
pass. Original controls reproduce two false positives for distinct binary values;
VPM fixes both. These SDK tests are local equality checks, not deployed database
measurements. All four module entry points have self-contained declarations and
isolated archive checks.

The process-isolated Node 24 / Bun measurements preserve the large Buffer
improvement: 67% on Node and 88.8% on Bun. Node nested Map comparison costs
18.4% more, while small records, Sets and two Firestore caller cases improve.
Bun React and equal-query comparisons improve; its other cases are inconclusive. The report includes raw samples, balanced process order and separate
identical-source controls. These are equality CPU measurements, not request latency.

See the [package contract](packages/vfast-deep-equal/README.md),
[conformance record](scripts/deep-equal-conformance/README.md) and
[paired measurements](packages/vfast-deep-equal/bench/results/README.md).

## vgoogle-gax

The public application runtime is independently written against **google-gax
6.14.0** for VentiMath's Firestore workflows. Root, fallback and gax exports now
select `app-runtime/`: RPC construction, authentication, calls, retries, paging,
streams, resource paths, metadata, locations and logical-call/attempt tracing.
Nine VPM dependencies remain. Ordinary REST requests use native fetch through
VPM auth/gaxios; the unused direct node-fetch and object-hash dependencies stay
removed.

Settings clone retries and per-call transport options, preserving frozen defaults
and explicit retry precedence. Cancellation settles pending initialization and
backoff; unresolved stubs time out. Streams respect backpressure, wait for gRPC
terminal status and avoid replaying delivered data without an explicit resumption
hook. Throwing retry hooks become stream errors. Paged-stream destruction cancels
an in-flight request without mutating caller inputs.

REST owns the selected response body, maps HTTP/abort errors without modifying
read-only native exceptions and enforces deadlines during body consumption.
Its incremental parser validates framing and ProtoJSON, handles split UTF-8 and
escaped strings, and emits a completed object before another chunk arrives.
Compiled paths preserve literal replacements and reject invalid/repeated bindings.
The independent JSON cache compiles the exact serialized snapshot, scopes gRPC
results by compiler and retains only native SHA-256 keys.

The rewrite is complete for this documented application scope. Private
`build/src` modules, administration/IAM/LRO, file-proto loading, bundling and
resumable-upload compatibility remain attributed upstream code. Lazy public
administration adapters preserve generated callers. Protocol schemas and some
compatibility declaration types are also retained; no whole-package clean-room
claim is made. Automatic mTLS discovery, browser runtime and unused customization
hooks remain outside the independent contract.

Seventeen focused application groups, paired real HTTP cases, stock Firestore
transactions/queries/bulk writes/Watch recovery, and OpenTelemetry SDK integration
pass on Node 24 and Bun. Stock Firestore comparisons match 23 results and 25
requests. Generated Firestore API checks retain all 320 upstream cases and match
31 requests across 24 RPCs; administration cases exercise retained compatibility.
Clean npm/Bun installs verify the 24-package VPM archive closure, both module
formats and TypeScript 7 declarations. The 751 active upstream GAX tests separately
cover the retained build, with four original skips.

Current [isolated measurements](packages/vgoogle-gax/bench/application-results/README.md)
cover settings merges, resource paths, cached descriptors and actual local
Firestore unary/stream calls. Balanced process order, raw samples and identical
upstream controls are retained. Results include selected dependency stacks and
do not establish deployed latency. Earlier cache and initialization reports
refer to their recorded sources, not this independent application rewrite.

Callback calls now return `undefined` like original GAX, preserving generated
Firestore wrappers' optional promise chaining. The previous cancellation-handle
return caused the full repository callback test to fail on both runtimes. Paired
success/error controls and the unchanged VPM caller test cover the correction;
promise cancellation remains available. The recorded application timings below
predate this return-contract repair.

Settings merging still costs more than upstream's shared objects: 132 versus
42 ns on Node, 153 versus 70 ns on Bun, after removing redundant copies. Those
regressions are established across all pairs; the other measured directions are
inconclusive against the controls. The extra ownership cost is disclosed rather
than turned into a whole-SDK speed claim.

See the [package contract](packages/vgoogle-gax/README.md) and
[verification boundary](scripts/gax-conformance/README.md).

## vopentelemetry-api

Based on **@opentelemetry/api 1.10.0**, retaining the API, no-op implementations,
native ESM, CommonJS and experimental entry with zero runtime dependencies.
Baggage input and output records are isolated by shallow copies, preserving
opaque metadata identity. Trace-state updates validate the existing grammar and
length limits, overflow parsing preserves the first 32 entries in wire order,
and immutable states cache serialized output. Original-package controls reproduce
the input/output mutation, invalid-update and overflow-order defects.

The shared global symbol and API compatibility version remain 1.10.0; the package
version is independently 0.1.0. Provider interoperability and upstream's duplicate
registration/version gates are preserved. Actual SDK 3.0.0/context manager 3.0.0
and Google gax 6.14.0 helpers verify async contexts and recorded parent/attempt
spans across CJS and ESM implementations. The original common suite passes all
1,151 cases on both runtimes. No telemetry exporter or SDK is bundled, and no
application deployment or cloud-export latency claim follows from these checks.

Repeated trace-state serialization takes 93–99.6% less time; eight-entry updates
improve 33% on Node and 30% on Bun. Baggage construction improves 36% / 10%.
Costs remain: setting an entry takes 5% / 13% more, Bun enumeration takes 134%
more (169 ns for eight isolated records), and Bun's full 32-entry first parse
plus serialization takes 5% more. Full gax tracing results are inconclusive
against same-upstream controls; no cloud-latency improvement is claimed.

See the [package contract](packages/vopentelemetry-api/README.md),
[fixture boundaries](scripts/otel-conformance/README.md) and
[paired measurements](packages/vopentelemetry-api/bench/results/README.md).

## vgrpc-js

The public application client is independently written against **@grpc/grpc-js
1.14.7**, using native HTTP/2, TLS, DNS and streams. It covers the GAX/Firestore
unary and streaming paths, authentication, deadlines, cancellation, GOAWAY,
reconnects, bounded retries, compression and message limits. Server/internal and
experimental compatibility remains upstream-derived and loads separately.

Independent metadata conversion preserves own `__proto__` keys and combined
binary values. Credential plans merge concurrently generated results in declared
order, check complete-plan equality, preserve modern Google Auth Headers and
reject failed authentication even when metadata is also supplied. Independent
namespace construction avoids inherited Object members. The frame decoder owns
partial input, grows storage geometrically and rejects oversized headers early.

The [public-client fixture](scripts/grpc-conformance/README.md) passes 42 checks
on Node 24 and Bun, with unchanged-upstream controls. Actual Firestore 9.4.0 / GAX
6.14.0 produce identical results for 23 workflows and decoded logs for 25 requests;
additional Watch tests verify reconnect/resume tokens. Twelve cross-implementation
calls verify all four RPC modes and TLS credentials. Clean npm/Bun archive
consumers use CJS/ESM on both runtimes and TypeScript 7.

The 508-case retained internal suite exercises the legacy compatibility runtime,
not the public client: Node passes 499 active cases; Bun passes 497 with two
matched original failures; nine original skips remain. Seventeen focused tests
and 1,504 frame/metadata comparisons also pass. No cloud deployment or adoption
is implied. See the [package contract](packages/vgrpc-js/README.md) for unsupported
advanced APIs and the [client measurements](packages/vgrpc-js/bench/client-results/README.md)
for isolated transport results. Earlier same-process transport recordings remain
[historical](packages/vgrpc-js/bench/results/README.md).

Separate [decoder measurements](packages/vgrpc-js/bench/decoder-results/README.md)
record one-byte 4 KiB fragmentation at 58% / 42% less time on Node / Bun and
ordinary 16 KiB fragmentation at 15% less on Node. Bun's ordinary fragmented case
is inconclusive against its control spread.

Channelz registry storage is independently implemented as a focused numeric-ID
AVL tree. The general ordered-map runtime dependency is gone.
Its seven handlers, all nine selected upstream network tests and 2,500 randomized
registry comparisons pass on Node and Bun. Lookup and membership changes are logarithmic; pages search for the starting ID
and then traverse the requested rows without rebuilding an index.
Fresh [registry measurements](packages/vgrpc-js/bench/channelz-results/README.md)
record Node paging at 79–81% less time, the 100-channel Bun page at 69% less, and
reference/release at 88% / 84% less on Node / Bun. Repeated middle-ID removal and
restoration among 10,000 children remains slower on Bun: 138 → 279 ns. Other
inconclusive cases and controls remain in the report. These diagnostic results
are separate from the earlier transport recordings above.

## vordered-map

The runtime dependency is eliminated. Channelz now uses its own numeric registry;
no VPM runtime package imports this general map. The following records describe
the retained upstream-derived implementation and its historical controls, not
an independent rewrite or the current gRPC runtime.

Based on **@js-sdsl/ordered-map 4.4.2**, retaining its red-black tree and complete
OrderedMap runtime method surface with zero dependencies. Shared navigation
methods and a lazy reusable pair proxy reduce iterator allocations. Foreign
iterators cannot mutate another map; detached/cleared iterators and retained
pairs at the end marker throw. This prevents the upstream sentinel-write bug
that makes missing-key lookups return an unrelated value. Reverse-end predecessor
movement is corrected, and indexed position access uses subtree counts in O(log n).

All 14 unchanged upstream tests, 54,500 mixed differential checks and all seven
gRPC 1.14.7 Channelz handlers pass on Node 24 and Bun. Channelz tracks diagnostic
entities and pages through them; these results do not claim faster HTTP/2 payload
processing. The [package contract](packages/vordered-map/README.md) explains pair
identity, iterator invalidation, stricter positions and index access, and the
retained limitation that erasing can swap other iterators' node payloads.

[Paired benchmarks](packages/vordered-map/bench/results/README.md) show 100-entry
iterator pages taking 11% / 42% less time on Node / Bun, and actual Channelz pages
8% / 24% less. Bun's 7.5% control bias limits the precise caller claim. Indexed
position access falls from 16.2 / 13.6 µs to 36 / 26 ns; gRPC does not use it.
Regressions remain: Node erase/reinsert batches cost 3.3% more, Bun updates 5.6%
more, and Bun shuffled insertion 5.1% more with a 3.6% control bias. Reference-count
changes are inconclusive against their controls. All cases and raw runs remain.

## vgrpc-proto-loader

Targets the runtime API of **@grpc/proto-loader 0.8.1**, with `vprotobufjs`,
`vlong` and `vlodash.camelcase` as its three dependencies. The upstream package's
fourth dependency, `yargs`, serves its separate code-generation CLI; that CLI is
not implemented here. Runtime loading for Google SDKs does not need it.

Root descriptor export already constructs each message's metadata. VPM reuses
that private data and per-type codecs within a load instead of rebuilding them
for every RPC. Public descriptor objects remain independently mutable, and new
loads observe changed JSON or file inputs. Namespace traversal avoids temporary
concatenation arrays, duplicate explicit resolution and descriptor Buffer copies.

A parsed `__proto__` method option is retained as own data rather than changing
the options object's prototype. `isAnyExtension` returns false for null and
primitives instead of throwing; inherited string `@type` remains compatible.
Upstream controls reproduce both behaviors. Protobuf 8 also fixes the descriptor
map round-trip failure reproduced with the stock protobuf-7 dependency. Metadata
follows protobuf 8, while selected message wire bytes match the stock 7.x stack.

**Evidence:** 18 focused tests, all eight upstream runtime tests, 185 comparison
groups across 36 conversion-option combinations, full Firestore descriptor data
and four `.proto` fixtures. Actual gRPC endpoints interoperate in both directions
across all four RPC modes. google-gax 6.14.0 loads files and JSON, and Firestore
9.4.0's generated client completes `getDocument`, `batchGetDocuments` and `write`
against a local upstream server. Both runtimes and upstream controls pass.
The retained test bodies and assertions are unchanged; one legacy import is
adapted during temporary TypeScript 7 compilation. Installed npm/Bun archive and
standalone declaration checks cover the public runtime surface.

[Paired benchmarks](packages/vgrpc-proto-loader/bench/results/README.md) show forced
Firestore loading through gax taking **28% less time on Node 24 and 27% less on
Bun**. Direct schema loading improves 33% / 30%, and an original-loader/protobuf-8
control still shows 19% / 20% gains. Node async-file loading and Bun serialization
are inconclusive against control variation. These measure schema/codec work,
not cloud-request latency.

## vlodash.camelcase

Replaces `lodash.camelcase` 4.3.0 without adding runtime dependencies. Ordinary
ASCII identifiers return directly or lowercase their initial letter. Other ASCII
names use compact tokenization, and only non-ASCII inputs initialize the retained
Unicode tables. Unicode boundaries, Latin mappings and joined-emoji capitalization
match the standalone package. There is no result cache or arbitrary input limit.

Native Symbol branding replaces spoofable `Symbol.toStringTag` checks. Zero
BigInts no longer throw, and zero-valued objects are coerced once rather than twice.
Those three differences have stock upstream controls. Dynamic global discovery,
duplicate lowercasing and full-word symbol-array allocation are removed.

**Evidence:** 18 focused tests and 347,735 exact differential comparisons pass on
Node 24 and Bun. The standalone package ships no tests; two unchanged canonical
Lodash camelCase tests contribute twelve assertions, explicitly scoped as selected
coverage. Actual proto-loader 0.8.1, gax 6.14.0 and Firestore 9.4.0 callers verify
13 synthetic aliases, generated client methods, wire round-trips and 17 shipped
Firestore methods, with 43 observed conversion calls. A separate run combines
VPM camel-case and protobuf implementations. Installed npm/Bun archives include
CJS, ESM and standalone TypeScript 7 declarations.

Equivalent browser bundles run without Node globals and with string code
generation disabled. Minified IIFEs are 4,793 bytes versus 5,619 upstream (15%
smaller); Node gzip is 2,264 versus 2,604 bytes. This includes the same four-string
caller harness, not a whole application bundle.

**Performance:** [paired measurements](packages/vlodash.camelcase/bench/results/README.md)
show short PascalCase RPC conversion taking 83% less time on Node 24 and 87% less
on Bun; already-camelCase names take 91% and 94% less. Latin-accent conversion
improves 12% and 7%. The actual 13-method gRPC loader improves about 7% on each
runtime. Full Firestore schema loading and Node's gax result are inconclusive
against process variation and identical-upstream controls. No application-level
speedup is claimed.

## vproto3-json-serializer

The baseline is **proto3-json-serializer 4.1.0**, checked October 30, 2026.
The two public conversion functions and Google's numeric-enum option remain,
with `vprotobufjs` replacing the sole package dependency. Reflected types from
both protobuf 7.6.6 and 8.8.1 are exercised.

Byte views retain their offsets; repeated/map scalar values receive the same
conversion as singular values. Signed durations, offset timestamp fractions,
calendar/zone validation, FieldMask casing, Any wrapper envelopes and JSON field
aliases are corrected. Scalar type/range checks cover every collection path.
Own prototype-named output properties remain data, recursion is bounded and
conflicting oneofs/field aliases fail. Unknown fields remain ignored.

Non-finite numbers inside Value are rejected instead of silently changing into
strings. Ordinary float/double fields retain their special-string mapping.
Fifteen focused tests and thirteen paired correction probes cover these behaviors.
All **316 unchanged upstream tests execute**: 310 pass with both protobuf 7 and
the independent VPM protobuf 8 runtime, with six explicitly verified differences
for that Value policy. Original serializer controls pass all 316 with either
runtime. Both NullValue presence cases now pass and are explicitly required by
the gate; stale exemptions from the earlier derived runtime are removed. No
assertion sources are edited or cases skipped.

Twelve checks including controls drive actual google-gax 6.14.0 fallback code
with Firestore 9.4.0 schemas: request bodies/URLs, decoded values, Status/Any error
details and resumable-upload start serialization. Both protobuf generations pass.
Synthetic data and a replaced outbound upload transport keep this a local caller
check, not live cloud or complete SDK verification. Browser bundles, packed
installations and declarations are also checked.

Paired local measurements show actual gax/Firestore request construction taking
11% less time on Node and 17% less on Bun, with response decoding taking 28% / 18%
less. These compare the serializer plus protobuf stacks. Direct Google-shaped
serialization, with identical protobuf types, takes 22% / 49% less time.
Remaining validation costs include 1 KiB byte input (+197 ns / 49% Node,
+482 ns / 103% Bun) and Bun Timestamp parsing (+58 ns / 31%). Bun byte-output
variation and indistinguishable Google-shaped input results are documented;
these are local CPU measurements, not application-throughput claims.

See the [package contract](packages/vproto3-json-serializer/README.md),
[fixture scope](scripts/protojson-conformance/README.md) and
[paired measurements](packages/vproto3-json-serializer/bench/results/README.md).

## vprotobufjs

The **8.8.1** application runtime is independently implemented: readers/writers,
generated-code helpers, reflection, message conversion, schema loading/parsing and
descriptors used by proto-loader, GAX and Firestore. `vlong` is its only runtime
dependency. Public entries do not load retained `src/` code. The separate internal
compatibility runtime, optional legacy extensions and generated schema data retain
upstream attribution; CLI/compiler and advanced tooling parity are not claimed.

Reader bounds are restored on failure, explicit lengths and wire widths are
validated, shared zero is immutable and prototype-named fields remain own data.
Presence, negative zero, UTF-8 validation, closed enums and message merging remain
compatibility requirements. Failed decodes can still advance their cursor.

On Node 24 and Bun, 343 paired message cases, 15 unchanged upstream binary/RPC
files and 185 loader comparisons pass. Actual Firestore callers produce identical
23 workflow results and 25 decoded RPCs, including transactions, bulk writes and
Watch. Browser bundles, archive installs and TypeScript 7 consumers are checked.
The 79-file / 2,877-assertion suite separately covers retained compatibility source;
it is not presented as coverage of the new public runtime.

The performance follow-up specializes message construction, codecs and conversion
once per schema, reduces short-string Buffer conversions and writer allocations,
and preserves the checked interpreter for CSP, closed enums and groups. It also
repairs short service-name lookup used by the actual GAX REST fallback caller.
The subsequent loader follow-up recognizes prefixed bundled Google schema paths
and deduplicates aliases. It clears 47 unexpected Firestore pipeline failures;
the full suite now reports 1,008 passes, one documented tracing-fixture failure
and 47 upstream-skipped tests on both runtimes. Thirty-two paired loader cases
and a browser fetch probe cover the repaired path.
Current process-isolated measurements replace the earlier independent and derived
runtime percentages; controls and raw samples remain visible. Actual proto-loader
serialization/deserialization takes **13% / 41% less time on Node** and
**27% / 30% less on Bun**. No repeatable higher-time result is established across
the seven tracked workloads on either runtime; several small differences remain
inconclusive. These are operation timings, not application latency claims. See the
[package contract](packages/vprotobufjs/README.md),
[fixture scope](scripts/protobuf-conformance/README.md) and
[wire measurements](packages/vprotobufjs/bench/application-results/README.md).
[Schema-loading measurements](packages/vprotobufjs/bench/loading-results/README.md)
are reported separately. A follow-up caches namespace child lists with mutation
invalidation and replaces per-child getter closures with direct properties.
The previous Node loading regression is removed: fresh wrapper-schema loading
takes 17–20% less time than upstream on Node and 23–39% less on Bun in the latest
measurements. Empty namespaces now defer their prototype-safe child dictionary,
matching the upstream empty-root shape required by GAX's REST loader. All 30
unit tests and 185 descriptor comparisons pass on both runtimes; the full
Firestore gate retains its documented expected failure and skips. The earlier
343 paired-message results remain recorded with their source snapshot. No
cross-root reflection cache is used.
The application runtime is built, but is not released or adopted by VentiMath.

## vlong

The baseline is **long 5.3.2**, checked November 1, 2026. The runtime is now
independently written: direct word operations, an independently assembled
memory-free WebAssembly multiplication/division/remainder kernel, and a native
BigInt fallback for absent or blocked WebAssembly. Both kernels preserve the
public mutable-word API and upstream receiver-directed mixed-signedness behavior.
The package version now matches the 5.3.2 compatibility target.

Complete integer/radix validation rejects silently accepted junk. Parsing validates
bounded decimal tokens before native conversion and uses constant-space word
accumulation for other inputs; formatting uses native
Number/BigInt conversion. Small `fromInt` values remain independent mutable
objects. Shared constants are frozen. Byte constructors require exactly eight
valid bytes, read array elements once and respect Uint8Array slices. These
intentional differences remain documented in the [package README](packages/vlong/README.md).

All **175 unchanged upstream/Closure cases**, eleven focused tests and seven
paired correction probes pass on Node 24 and Bun. An independent BigInt oracle
checks arithmetic and conversions; 2,496 mixed-signedness/boundary comparisons
match the original with both kernels. Sixteen real caller paths verify
protobuf.js 8.8.1/7.6.6, proto-loader 0.8.1 and google-gax 6.14.0, including exact
wire bytes, timestamps, limits, defaults and version-specific int64 map keys.
This is integer-boundary coverage, not a claim of full SDK verification.

[Fresh process-isolated measurements](packages/vlong/bench/rewrite-results/README.md)
cover the independent runtime. All four measured protobuf paths take 43–68%
less time on Node and 12–41% less on Bun. Independent small objects and validated
byte construction retain nanosecond-scale costs, documented beside the gains.
Earlier reports describe the retained arithmetic
implementation and are historical. Local CPU timings do not establish application
or network throughput gains.

## vobject-hash

The baseline is **object-hash 3.0.0**, checked October 30, 2026. Ordinary
serialization remains compatible. Plain strings use a direct crypto path and
algorithm names are indexed once. This preserves the exact cache keys used by
the original google-gax 6.14.0 gRPC and fallback protobuf caches. Current
`vgoogle-gax` independently owns this small JSON-only operation with native
SHA-256, removing the need for a general object serializer. No VPM runtime
package now depends on `vobject-hash`; the retained code is not counted as an
independent rewrite.

Corrections frame Buffer lengths, retain unordered binary bytes, hash DataView
windows, preserve sparse holes and map key/value roles, include file timestamps,
and return actual passthrough bytes. Bigint typed arrays are supported. Options
are read from own properties and validated. These fixes intentionally change
affected digests; persisted fingerprints may need migration. Node 24/Bun are
the targets; upstream's browser crypto bundle is not included.

All 68 retained upstream cases pass with documented fixture repairs, alongside
18 focused tests and nine paired upstream-failing probes. Generated differential
inputs cover twelve option configurations. Actual gax modules execute twelve
instrumented cache calls per run, covering cache identity, clear, forced loads,
immutable inputs and protobuf round trips. Both runtimes, original controls,
packed npm/Bun installs and standalone declarations are checked.

[Historical measurements](packages/vobject-hash/bench/results/README.md) cover
the retained serializer and the original upstream cache caller. They use the
older shared-process methodology and do not establish current GAX performance.
See the isolated [current GAX report](packages/vgoogle-gax/bench/application-results/README.md)
for the replacement caller.
[API, digest migration and limits](packages/vobject-hash/README.md).

## vgoogle-cloud-storage

Targets **@google-cloud/storage 8.4.0**, checked November 1, 2026. The app-used
Storage client is independently implemented throughout, including authenticated
dispatch, metadata and listing, resumable uploads, downloads and signed forms.
Six VPM dependencies replace the previous thirteen. Unused SDK administration
classes and their declarations have been removed; this is scoped compatibility,
not a full SDK claim. [Supported APIs and exclusions](packages/vgoogle-cloud-storage/README.md).

Existing endpoint isolation, checksum ownership, V2/V4 canonical signing,
per-upload retry policy, frozen input support and cancellation fixes remain.
Resumable writes validate acknowledged ranges and query the session before
replaying a partially persisted chunk. Downloads validate wire checksums before
decompression, preserve backpressure and stop on cancellation. Repeated listing
tokens and custom checksum failures reject rather than hanging or escaping.

Node24/Bun verification includes 110 retained original tests, 50 focused groups,
25-request local HTTP scenarios, save/multipart controls, Firebase Admin callers
and two-server endpoint controls with independent RSA form verification. Packed
npm/Bun CJS/ESM and TypeScript7 consumers check the reduced declarations.
No cloud credentials or production deployment are involved.

[Complete-client measurements](packages/vgoogle-cloud-storage/bench/client-results/README.md)
record construction, signing, checksums and local HTTP operations with balanced
isolated processes and identical-source controls. Multipart uploads take 42%/63%
less paired time and resumable uploads 46%/53% less on Node/Bun. Canonical signing
headers still cost 69%/74% more; Node custom-endpoint construction costs 13% more.
Full RSA signing, metadata and download timing directions remain inconclusive.
Previous multipart, stream,
save and client reports remain historical; local HTTP does not establish cloud
latency or attribute gains solely to this package.

## vmime

The baseline is **mime 4.1.2**, checked October 30, 2026. Full/lite tables
preserve its 1,016 MIME types, 1,240 extension assignments and preference order.
Lookup scans only the suffix. Custom definitions are atomic on conflicts and
invalid entries; privately locked instances resist prototype-call mutation, and
inspection Maps and exported table arrays cannot change built-in mappings.
Empty Content-Type misses return `null`. The package supports CJS/ESM, standalone
types, a renamed CLI and a browser-target bundle, with zero runtime dependencies.

All 15 retained upstream cases pass on both runtimes, alongside ten focused
cases, exhaustive tables, 5,000 seeded paths and six checked behavior differences.
Actual Storage 8.4.0 upload/compose callers pass with mime 3, mime 4 and VPM;
explicit metadata, gzip bytes and inference are checked with mocked transport.
The current data adds 69 extensions, changes 11 assignments and removes two
relative to mime 3; `.js`/`.mjs` become `text/javascript`. These are recorded
migration differences, not failures to replace an older package family.

[Measurements](packages/vmime/bench/results/README.md) show 69% less lookup
time on Node and 53% less on Bun for the Storage-style object name. Full-table
construction remains slower (about 0.54 vs 0.37 ms on Node, 0.59 vs 0.29 ms on
Bun), as do two small Bun operations. A noisy Node constructor control is
explicitly flagged; these are local CPU measurements, not application speedups. [API, scope and provenance](packages/vmime/README.md).

## vfast-xml-parser

The baseline is **fast-xml-parser 5.11.2**, checked October 30, 2026. All six
runtime dependencies now use VPM replacements; the seven-package external runtime
tree also includes `vanynum`. The stable parser/validator API and builder re-export
are covered. CLI and experimental v6 APIs are excluded.

The adapted parser reuses compiled setup, scans text in slices, snapshots options,
resets document state after success/failure, validates depth/entity budgets, applies
one self-closing name transformation and checks callback-produced names/attributes.
Filters are deterministic, grouped predicates work, and XML declaration version
handling is independent of output processors. Validation rejects malformed roots,
attributes, declarations and references that upstream can accept. Default parsing
retains upstream permissiveness; full XML/DTD/schema conformance is not claimed.

The [fixture](scripts/xml-parser-conformance) executes 331 retained cases: 321
unchanged passes, one timing case that checks outputs and permits zero elapsed
milliseconds, seven specified validation differences and two originally disabled
diagnostics. One 102 MB upstream asset test is omitted; generated >1 MB parsing,
1,000 seeded round trips, 35 paired discriminators and 50 focused tests cover the
implementation. Actual Storage 8.4.0 calls verify three multipart uploads and
12 mocked requests with string/Buffer responses, checksums and completion XML.
Public types, CJS/ESM exports and packed consumers are checked on Node 24 and Bun.
A browser-target VM check caught and fixed dynamic context imports in `vis-unsafe`;
its literal imports preserve the same rules and allow the parser bundle to execute.

[Measurements](packages/vfast-xml-parser/bench/results/README.md) include fresh
Storage-shaped parses, reuse, attributes, ordered output, entities and validation,
with three processes and identical-upstream controls per runtime. Fresh Storage-shaped
parses take about 32% less time on Node and 27–28% less on Bun in this sample;
all 13 aggregate cases favor VPM, with noisy cases documented. These measurements
do not establish end-to-end upload gains or deployed adoption.

## vfast-xml-builder

The baseline is **fast-xml-builder 1.3.1**, checked October 30, 2026. The adapted
ordinary and ordered serializers use VPM's path matcher and XML naming packages;
both direct dependencies have replacements. CommonJS/ESM exports and declarations
cover the callable builder and its options without claiming phantom runtime types.

Single-character array names, null item order, Date array values and null-prototype
attribute groups work. Text-only objects invoke processors once; inherited text
cannot replace own children, and object-valued processor results are escaped after
conversion. Attribute regexes are repeatable, selective filtering works across
ordered/grouped/raw children, and predicates inspect original attribute values.
Sanitizer results must themselves be valid names. Callback paths are read-only.

Configuration is copied/frozen, cycles and same-builder callback reentry reject,
and depth bounds cover structured raw traversal as well as ordinary/ordered nodes.
Raw strings remain intentional markup; the builder is not a complete XML validator
or an output-size limiter. Existing default-name permissiveness, boolean flags'
truthiness and differing pretty-print newline conventions are documented.

The [fixture](scripts/xml-builder-conformance) executes all 136 retained upstream
cases: 135 pass unchanged, with one originally disabled formatting mismatch
explicitly reproduced on both implementations. Seventeen paired discriminators
and 17 focused tests cover fixes, depth matrices, reuse and 4,000 generated escaping
comparisons. Actual parser 5.11.2 callers and Storage 8.4.0 one-/three-part uploads
verify escaped completion bodies and eight mocked HTTP requests. Browser bundles,
packed installs and declaration consumers are checked.

[Benchmarks](packages/vfast-xml-builder/bench/results/README.md) retain source hashes,
three fresh processes and identical-upstream controls per runtime. Ordinary calls
avoid unused path/name work, and default escaping uses an inline loop. These are
serialization measurements, not end-to-end upload speedups or deployed adoption.

## vnodable-entities

The baseline is **@nodable/entities 3.1.0**, checked October 30, 2026. Both codecs
and all 15 categorized tables remain available with zero runtime dependencies,
CommonJS/ESM exports and self-contained declarations. The combined table retains
932 names, including 23 nonstandard aliases; it is not a complete HTML5 table.
Four standard-name mappings are corrected: ocirc, boxDl, boxdL and af.

Numeric references require complete valid digits, preserve malformed references,
and apply XML Char restrictions to U+FFFE/U+FFFF as well as nulls/surrogates and
XML 1.0 controls. Long names and leading-zero references are no longer silently
limited to 32 characters. Replacement text is always literal and single-pass.
Registration uses own keys and validates before committing maps or resetting
budgets. Unknown hook results reject, reentrant mutation is blocked, and failed
registration cannot replenish expansion budgets. Post-checks run on plain/empty
strings too and must return strings. Reset restores the initial XML version,
preventing a prior XML 1.1 document from changing a later default-version parse.

Infinity remains supported because the current parser uses it for unlimited
counts. NaN, negative/fractional/unsafe limits reject. Attempted expansions remain
charged after rejected output. These are expansion limits, not complete document
size, callback-output or DTD nesting limits. Explicit leave/remove precedence and
finite encoder quotas returning a literal suffix preserve upstream contracts.

Encoding handles ASCII and arbitrary-length custom matches with longest-prefix
selection, immutable map caching and isolated trie inspection. Mutable/accessor
maps are never shared through the cache. Three upstream ASCII output expectations
are explicitly adapted; the other retained expectations stay unchanged.

The [fixture](scripts/nodable-entities-conformance) runs all 246 upstream cases,
19 paired discriminators, 17 focused tests, every Unicode code point under both
XML versions, and 10,000 independent encoder comparisons. Actual parser 5.11.2
checks cover entities, attributes, DTD hooks, budgets and reuse. Storage 8.4.0
completes two multipart uploads with six mocked requests and escaped-key decoding.
Browser bundles execute successfully and discard unused entity tables.
[Benchmarks](packages/vnodable-entities/bench/results/README.md) retain three fresh
processes and identical-upstream controls on both runtimes, including regressions.
No application dependencies are automatically migrated.

## vpath-expression-matcher

The comparison baseline is **path-expression-matcher 1.6.2**, checked October 30,
2026. The replacement has zero dependencies and supplies all four public
constructors through CommonJS and ESM with self-contained declarations.

Deep wildcards correctly match zero levels, preserve root anchoring and handle
repeated anchors. Matching is iterative, with a fixed-suffix shortcut for common
stop paths. Parsing handles separators inside attribute values and multi-character
separators. Expression sets distinguish separator choices and preserve upstream's
bucket priority. Namespace/tag counters do not collide, and attribute queries
ignore inherited properties. Invalid brackets/nth indices reject explicitly;
`:last` rejects rather than silently ignoring an unknowable future-sibling test.

Compiled patterns have private state and frozen inspection copies. Cached views
have no exposed matcher, and sealed sets cannot be reopened by editing fields.
Snapshots copy structural arrays/maps and attribute records; restore validates
before changing state. Nested attribute values remain shared references. Current
node predicates and explicit ancestor-attribute retention preserve the streaming
API; this does not add general ancestor predicates or an XPath engine.

The [retained fixture](scripts/path-matcher-conformance) runs all 131 upstream
blocks, with eight documented assertion adaptations and 338 passing assertions.
Unchanged upstream tests record six precise stale read-only inconsistencies.
Fourteen package tests include 60,000 independent DP comparisons and a
15,000-level path. Thirteen paired discriminators prove corrected behaviors.
Actual parser 5.11.2/builder 1.3.1 imports exercise stop paths, callbacks, reuse,
attributes and both builder modes. Storage 8.4.0 performs two multipart uploads
with six mocked requests through the actual XML and upload code.

[Benchmarks](packages/vpath-expression-matcher/bench/results/README.md) record
three fresh processes and an identical-upstream control on each runtime, including
all regressions. Snapshot validation/isolation costs are measured separately from
ordinary XML traversal. These checks do not imply a deployed application migration
or an application-wide speedup.

## vxml-naming and vis-unsafe

The baselines are xml-naming 0.3.0 and is-unsafe 2.0.2, current on October 30,
2026. Both replacements have zero dependencies. `vxml-naming` follows the same
name grammar for XML 1.0 Fifth Edition and XML 1.1 Second Edition, fixing omitted
U+0487/supplementary characters and incorrectly admitted multiplication/division
signs. It enforces normalized Nmtokens, provides consistent UTF-16 diagnostics,
repairs QName components and invalid Unicode, rejects coercion, and validates
cache limits. Numeric/nested version options from the current parser remain
accepted because both supported XML editions use identical name productions.

`vis-unsafe` retains all nine upstream contexts and their patterns. It makes
global/sticky matching repeatable, checks entire custom rule lists, and isolates
built-in regexes from caller mutation. Boolean HTML/XML checks combine rules by
identical flags without constructing match metadata. These are heuristic checks,
not a substitute for escaping, parameterized queries or parser resource limits.
The CJS implementation and ESM facade load all contexts; upstream's potential
per-context tree shaking is not preserved.

The [fixture](scripts/xml-helpers-conformance) executes all 78 naming and 294
unsafe-string upstream cases. Eight naming assertions are explicitly corrected
to the XML specifications; the unmodified suite runs against upstream. Nine
focused tests and one retained-suite gate are in the root count. Additional
controls reproduce 14 upstream/VPM differences and check 20,000 seeded scanner
comparisons. Naming tests cover every Unicode code point at a name start and
continuation plus 20,000 repair/validation combinations.

Actual parser 5.11.2 and builder 1.3.1 source runs six differential parser cases,
a supplementary entity case and five builder cases. Storage 8.4.0 performs two
multipart uploads with six mocked requests through these XML sources. Ordinary
Storage responses construct validators but do not call name/entity checks;
dedicated DTD and builder cases establish those paths. The pinned upstream parser's independent
`XMLValidator` has a BMP-only grammar; [vfast-xml-parser](packages/vfast-xml-parser)
now replaces it with the VPM naming grammar. The builder validates names only
when `sanitizeName` is configured.

[Name benchmarks](packages/vxml-naming/bench/results/README.md) show faster
invalid-start diagnostics and valid-name sanitization. BMP QName checks remain
7.2% slower on Node and 12.7% on Bun; invalid-name repair is 9.9% / 38.9% slower.
[Predicate benchmarks](packages/vis-unsafe/bench/results/README.md) show plain
HTML/XML entity checks taking 73.5% / 67.2% less time and long plain text taking
68.1% / 16.3% less time on Node / Bun. Early script matches remain 38.8% / 23.5%
slower, and diagnostic pattern isolation adds cost: first-reason results take
94 → 149 ns on Node and 35 → 123 ns on Bun. Full results include all-match,
custom-regex and cache cases, paired processes, source hashes and identical
upstream controls. These utility measurements do not establish application gains.

## vanynum and vstrnum

The comparison baselines are anynum 1.0.1 and strnum 2.5.1, verified against
current npm versions on October 30, 2026. `vanynum` uses pinned official Unicode
18.0.0 data: 770 decimal digits, including 160 absent from upstream's list.
Compact typed lookup pages occupy 13,308 bytes versus upstream's 63,904-byte BMP
table plus supplementary Map; these figures exclude module/object overhead.
Non-digit text, unpaired surrogates and the existing three-minus policy are preserved.

`vstrnum` uses `vanynum` and checks grammar, exponent and leading-zero policies
before overflow handling. Radix overflow follows the infinity option too. A
single integer zero is accepted in signed zero and fractional exponent inputs;
global/sticky exclusions restore their state, and direct own-field option reads
avoid merging and prototype injection. Ordinary decimal precision checks and the
upstream exponent/radix rounding policy remain explicit in its README.

Both packages pass all 79 retained upstream cases plus 14 focused tests and a
root-suite conformance gate on Node 24 and Bun. Exhaustive Unicode checks cover
all code points. Current fast-xml-parser 5.11.2 source runs 12 differential XML
cases and two intentional-difference cases; Storage 8.4.0 performs two multipart
uploads with string/Buffer XML, producing 70 instrumented numeric-parser calls.
Its bundled CJS dependency is tested using the same release's unbundled source
with only the strnum import adapted. No live application migration is claimed.

The [fixture](scripts/numbers-conformance) retains sources, SHA-256 hashes,
licenses, upstream controls and generation checks. Package READMEs document each
intentional difference; [normalization benchmarks](packages/vanynum/bench/results/README.md)
and [parsing benchmarks](packages/vstrnum/bench/results/README.md) retain every
run and control. The parser now uses process-isolated Node 24 / Bun recordings,
which retain substantial parsing gains and mark inconclusive cases. The older
normalization figures remain provisional until separately remeasured. Neither
measurement establishes whole-application gains.

## vhtml-entities

Targets **html-entities 2.6.0**, preserving its full XML/HTML4/HTML5 named data,
canonical encoding choices, mode character sets and body/attribute/strict scopes.
Named lookup tables are frozen and have no prototype. Numeric decoding preserves
U+10FFFF, replaces surrogate references, and rejects malformed single references
without truncating junk or producing NUL. Attribute decoding correctly accepts
numeric references before equals signs. Numeric zero encodes as `0`, and own
configuration and text contracts are validated explicitly.

The original controls reproduce each corrected result. All 30 retained runtime/
metadata cases and 21 focused tests pass on Node 24 and Bun, including all named
tables and thousands of generated inputs. Storage **8.4.0**'s actual ApiError
constructor verifies error-body conversion, bytes, combined/deduplicated messages
and structured-message bypass. No live cloud service is used. XML's historical C1
numeric remapping and encoder control-character/lone-surrogate behavior remain
compatible; this API is an entity converter, not an HTML sanitizer or XML validator.

The [package README](packages/vhtml-entities/README.md) has the explicit upstream/
VPM comparison; [paired benchmarks](packages/vhtml-entities/bench/results/README.md)
retain raw samples, source hashes, three processes and identical-code controls.
Plain-text decoding takes about 83% / 39% less time on Node / Bun; Storage-shaped
errors take about 7% / 17% less and numeric decoding about 32% / 35% less. Short
special-character encoding takes 53% / 48% less. Bun Unicode `nonAscii` encoding
is a repeatable 21% regression; dense named decoding varies in direction across
processes. These are local conversion costs, not cloud or application throughput.

## vretry and vasync-retry

`vretry` targets **retry 0.13.1**. Reset cancels timers and clears errors, reserved
error messages are counted correctly, retry budgets use a monotonic clock, zero
budgets are honored, and long delays avoid native timer overflow. Validated own
configuration bounds allocation. Callback wrappers preflight method replacement,
preserve receivers and ignore stale or duplicate completions.

`vasync-retry` targets **1.3.3**, replacing its sole dependency with `vretry`.
Options remain untouched, bail is terminal, late task rejections stay observed,
falsy failures keep their cause, and throwing/rejected hooks settle the operation.
The retry budget is a scheduling limit, not a hard deadline or active-I/O cancel.
Neither package provides idempotency.

All 35 retained upstream cases and 35 focused cases pass on Node 24 and Bun.
Current Storage **8.4.0** multipart retry methods execute 15 operations / 21
attempts with both libraries. The fixture records existing immediate-part rejection,
resumed-part numbering and abort-result behavior; these SDK issues remain outside
the replacement's guarantees. See the package READMEs for explicit upstream/fix
tables and the [fixture](scripts/retry-conformance/README.md) for adaptations.

[Scheduler measurements](packages/vretry/bench/results/README.md) show operation
creation taking 42% / 71% less CPU time on Node / Bun. Wrapper construction costs
more (50 → 687ns / 59 → 481ns) due to validation and property handling; calls through
an existing wrapper take 37% / 53% less. Reset and error counting also retain
measured regressions. Storage uses operation creation, not callback wrapping.
[Promise measurements](packages/vasync-retry/bench/results/README.md) show configured
async success taking 24% / 37% less and bail about 30% less. Bun thenables take
about 5% more. The real 1ms retry is timer-dominated with noisy controls; no network
latency improvement is claimed. Raw samples, source hashes and controls are retained.

## vyocto-queue and vp-limit

`vyocto-queue` implements the current **1.2.2** queue API without dependencies.
Its private state is initialized directly rather than calling a subclass override
during construction. FIFO operations, live linked iteration, partial draining and
empty-queue reference cleanup preserve current upstream behavior.

`vp-limit` targets **7.3.3**, including mutable concurrency, options-object creation,
`rejectOnClear`, `map` and `limitFunction`. Free slots bypass queue records and
intermediate promises. Queued work preserves the submitting async context; task
failures release capacity and iterator failures retain rejection observers.
The default clear operation intentionally leaves discarded promises unresolved;
callers awaiting them should opt into `rejectOnClear`. Neither implementation
bounds pending work or cancels active I/O.

All 37 retained upstream cases and 23 focused cases pass on Node 24 and Bun.
Storage **8.4.0** uses the replacement in delete, permission-change, upload and
download batches; installed p-limit 3.1.0 and current 7.3.3 provide caller controls.
See [queue measurements](packages/vyocto-queue/bench/results/README.md) and
[limiter measurements](packages/vp-limit/bench/results/README.md) for paired
results, fresh-process variation and identical-upstream controls. These local
operation costs do not establish application or cloud-transfer throughput gains.
Limiter task cases take 23–41% less time on Node and 17–42% less on Bun. Most
queue operations remain near upstream; Bun draining takes about 19% less time.
Tiny queue creation and roundtrip results are noisy, including regressions, and
are retained with controls rather than claimed as wins.

## vpromisify and vprojectify

Both target the current **6.2.1** packages without runtime dependencies.
`vpromisify` preserves callback delegation and promise tuples while snapshotting
options, skipping prototype accessors, preflighting immutable methods and
ignoring inherited wrapper flags. Callback conversion assimilates thenables,
reports synchronous throws asynchronously and wraps falsy rejection reasons
with `ERR_FALSY_VALUE_REJECTION` instead of passing a success-shaped error.

`vprojectify` substitutes project IDs literally, handles null-prototype records
and uses iterative traversal for deep/cyclic graphs. It visits own enumerable
data fields, preserving ordinary record identity and cloning arrays; accessors,
streams, byte views and class instances are opaque. Mutations are not
transactional if a later field fails.

All 32 upstream cases and 36 focused cases pass on Node 24 and Bun. Actual
Storage **8.4.0** checks verify 36 callback/promise wrapper invocations and seven
project substitutions across metadata, existence, error, query, JSON, URL and
multipart paths. See [vpromisify measurements](packages/vpromisify/bench/results/README.md)
and [vprojectify measurements](packages/vprojectify/bench/results/README.md) for
paired timing results, controls and remaining tradeoffs. Node promise conversion
takes 19–22% less time, and nested project substitution 45–46% less; the latter
improves 11–15% on Bun. Remaining costs include Node wrapper creation (+32%,
about 7 ns), Bun class wrapping (+52%, about 1.7 microseconds per 20 methods),
Bun flat-record substitution (+21%, about 24 ns), and tiny unchanged-input
checks. These are local operations, not application throughput measurements.

## vpaginator

Targets **@google-cloud/paginator 7.2.0**, with `vextend` as its only dependency.
It snapshots pages without mutating them, respects readable high-water marks,
validates limits, ignores duplicate or late callbacks, and cancels pending
request handles when supplied. Query snapshots omit inherited fields, stream
options cannot override lifecycle methods, and wrapping is idempotent.

Current Storage **8.4.0** bucket, file and HMAC-key callers pass with promises,
callbacks, manual pagination, object streams, limits and errors. All 65 upstream
cases and 28 focused cases pass on Node 24 and Bun. Storage does not return its
listing HTTP handles: pagination cancellation prevents future pages but cannot
abort those in-flight HTTP calls. At most one request and one page snapshot are
retained alongside the readable queue; automatic aggregation retains all records.

[Paired performance results](packages/vpaginator/bench/results/README.md) retain
three comparison processes and an identical-upstream control for each runtime.
Query preparation takes 21–34% less time on Node and about 60–61% less on Bun.
One-page aggregation takes 4–7% / 19–26% more, ten-page aggregation 23% / 31%
more, and 128-object delivery 32% / 45% more (Node / Bun). The slow-consumer
stress case is effectively unchanged on Node and 15% slower on Bun. Controls,
process variation and absolute timings are retained. No application throughput
claim is made.

## vduplexify

Targets duplexify **4.1.3**. Native Node 24/Bun streams replace all four runtime
dependencies: readable-stream, inherits, end-of-stream and stream-shift. The
adapter retains independent attachment, replacement, nested corking, drain
backpressure, 16 KiB/16-object defaults, and constructor/subclass APIs.

`end(false)`, `end(0)` and `end('')` preserve object-mode values. Frozen options
work and `.obj` respects an explicit watermark. Destruction settles pending
writes and finalization callbacks, removes adapter listeners and destroys a
shared source/sink only once. `destroy:false` preserves caller ownership even
for streams attached after destruction. Premature close now reports
`ERR_STREAM_PREMATURE_CLOSE`; invalid attachments fail before replacing the
current stream. Native lifecycle overrides are rejected.

Normal completion preserves the pending HTTP response after upload writes
finish. Explicit `autoDestroy:true` opts into native completion destruction;
the default retains upstream's error-only destruction behavior. Byte chunk
boundaries may coalesce through native `read()`. See the [package API](packages/vduplexify/README.md)
for finalization, ownership and null-attachment semantics.

All upstream cases run with the documented premature-close assertion addition.
Current Storage download/multipart and google-gax retry, client, bidirectional
and cancellation callers run with published controls, keeping VPM retry and
transport implementations constant. These checks cover actual SDK code against
local services; they do not establish full SDK parity or production adoption.

[Paired benchmarks and identical-upstream controls](packages/vduplexify/bench/results/README.md)
cover setup, transfers, a one-byte buffer stress case, replacement and a real
google-gax bidirectional wrapper. Node construction takes 43–46% less time and
ordinary transfers take 23–37% less. Bun construction takes 26–39% less; ordinary
transfer differences are small. The one-byte-buffer stress case remains 31%
slower on Node and 10% on Bun; Node sink replacement is 10% slower and the Bun
gax wrapper is 13% slower. Gax controls are noisy, so precise end-to-end speed
claims are unwarranted. All samples, controls and process variation are retained.

## vteeny-request

**Target:** teeny-request 11.1.1 callback/download API and Cloud Storage 8.4.0
multipart uploads. Four upstream dependencies become four VPM dependencies:
`vnode-fetch`, both proxy agents and `vstream-events`. The complete runtime
subtree uses VPM packages; this does not imply application deployment.

The replacement uses one Node-stream transport on Node 24 and Bun. It enforces
a total deadline through redirects and response consumption, closes connections
when downloads are canceled, and destroys stalled or future multipart inputs
when uploads fail. Multipart supports arbitrary sequential parts and completes
string-only bodies. Upstream supports two parts and leaves two-string uploads
unfinished. Headers, exact byte views, defaults and pool options are snapshotted;
query fields append to existing parameters and fragments are removed. Error
messages omit request URLs, credentials and response excerpts.

Agent caching includes the proxy, protocol and configuration instead of only the
destination protocol. The cache is bounded to 64 entries, preserves active
requests during eviction/closure and enables proxy keep-alive for `forever`
requests. Statistics continue to count requests awaiting headers, including
correct settlement across `resetStats()`. Optional size limits bound callback
and stream consumption. Callback text decoding avoids retaining an extra copy
of every byte chunk while preserving UTF-8 boundaries and immutable output.

**Verification:** 28 focused tests, all 116 active upstream cases on Node 24 and
Bun, and real Storage callback retries, download retries and streamed multipart
uploads. The completion-aware upstream harness retains two skipped tests and
requires the published Node control to reproduce two original assertion
mismatches; see the [fixture explanation](scripts/teeny-conformance/README.md).
Types, packed imports, exact archive contents and composed integrations are
checked separately. Older teeny majors and the full `request` API are not targets.

**Measurements:** [paired requests and controls](packages/vteeny-request/bench/results/README.md)
show about 55%/37% less time for HTTP proxy calls on Node/Bun and about 94%
less for TLS proxy calls, primarily from honoring keep-alive. Node direct-call
medians favor VPM, but noisy controls limit precise claims. Bun direct callback
medians retain overhead, and upload/download differences are inconclusive across
processes. Defaults creation adds about 2 µs on Node and 0.5 µs on Bun for
validation and snapshots. The report includes every sample and control.

## vhttp-proxy-agent

**Target:** http-proxy-agent 9.1.0, with explicit migration coverage for
teeny-request 11.1.1 and Cloud Storage 8.4.0 paths still using 7.0.2. Two direct
VPM dependencies replace three upstream dependencies; the optional native
Kerberos peer is unnecessary for these callers. Automatic Negotiate and
`onProxyAuth` are rejected explicitly, so this is scoped forwarding compatibility.

Absolute request targets and headers are prepared at registration, avoiding a
second buffered-request rewrite after connecting. Delayed agent delegation
verifies the existing header prefix and preserves queued UTF-8/binary body bytes
and pending-byte accounting. Origin-form paths remain bound to the requested
authority, including paths beginning with `//`; custom Host headers do not
redirect the target. Dot segments and escapes are preserved, fragments removed.

Configuration is validated and copied; empty and zero header values survive,
case variants share authentication decisions, and providers run once per request
without mutation. TCP/TLS establishment has a finite default deadline, and
cancellation or destruction closes the pending socket. TLS readiness follows
certificate verification. Diagnostic events redact proxy credentials, query and
fragment; logs omit request/header contents. HTTP destinations have an explicit
protocol, avoiding unnecessary stack inspection on each request.

**Verification:** 23 focused tests and all 16 pinned upstream cases pass on both
Node 24 and Bun. Published upstream passes the same suite. Eight real
teeny-request/Storage callback and streaming paths exercise HTTP/TLS forward
proxies, Basic authentication and exact bodies; the 7.0.2 control passes too.
Root integration instruments and exercises the replacement, while archive gates
check packed dependencies, files, CJS/ESM exports and standalone declarations.
See the [API and intentional differences](packages/vhttp-proxy-agent/README.md)
and [conformance fixture](scripts/http-proxy-conformance/README.md).

**Measurements:** the [paired benchmark report](packages/vhttp-proxy-agent/bench/results/README.md)
records construction, request preparation, complete HTTP/TLS proxy requests,
streamed bodies and queues against 9.1.0. Node keep-alive traffic and queued
batches take about 21–22% less paired time; Bun TLS-proxy keep-alive and queues
improve about 10%/9%. Construction adds 0.5–2.0 microseconds depending on runtime
and options. Bun dynamic headers add 63 ns, and complete GETs with a new agent
remain 3.3% slower. Controls and process variation are reported alongside every
case. These local transport measurements do not demonstrate an
application-wide performance improvement or application adoption.

## vstream-events

Targets stream-events 1.0.5 and removes its `stubs` dependency. Read and write
notifications have independent once-only state: upstream shares a mutable
counter, leaving one direction emitting repeatedly. VPM preserves exact method
results instead of replacing them with `emit()`'s boolean result when listeners
are present. Original functions are restored before invoking user code, so
reentrancy cannot duplicate notifications or overwrite application replacements.
Readable-only and writable-only objects are supported, with both methods
validated before mutation. Explicit redecoration remains supported.

All four upstream tests and 21 focused package tests pass on Node and Bun.
Current teeny-request 11.1.1 preserves lazy reading and exact download bytes;
Cloud Storage 8.4.0 and google-gax 6.14.0 retry caller paths also pass with the
replacement. Independent controls reproduce the two upstream notification bugs.

Native chunk/object stream benchmarks take 22–32% less time on Node 24 and
28–30% less on Bun. Native PassThrough setup costs 73 ns more on Node and 14 ns
more on Bun in raw medians; Node's paired setup regression is 59.3%. HTTP
processes vary too much to establish a throughput improvement. See
[all samples and controls](packages/vstream-events/bench/results/README.md) and
the [package contract](packages/vstream-events/README.md), including restoration,
exceptions, descriptors and redecoration behavior.

## vretry-request

Targets retry-request 9.1.0. Direct option snapshots eliminate its `extend`
dependency while ignoring inherited fields, retaining undefined defaults and
validating numeric bounds. Callbacks settle once, and abort cancels both active
requests and queued retries. Streams isolate attempts, discard rejected bodies
and completion events, retain backpressure and fail explicitly on premature
closure. Retry budgets use a monotonic clock; exhausted budgets deliver the last
response/error instead of hanging. The transport still owns active-request and
body timeouts.

Teeny-request 11.1.1 attaches a response-body pipeline during its response event.
Destroying that source earlier in the same dispatch crashes current Cloud Storage
download retries with `ERR_STREAM_UNABLE_TO_PIPE` on both Node and Bun. VPM
immediately detaches the discarded attempt and defers teardown to a microtask,
allowing pipeline attachment to finish. Independent upstream controls reproduce
the failure, while VPM passes the retry. Cloud Storage 8.4.0 callback/download
paths and google-gax 6.14.0's retry-request stream branch are checked; the SDKs'
other retry engines remain outside this package's scope. The integration alias
covers 9.1.0 only, leaving older installed callers for migration.

Paired callback overhead is 39–52% lower on Node 24 and 33–42% lower on Bun.
HTTP differences are within measurement noise. Node's 32-chunk and Bun's 16KiB
stream medians are each +4.2%, with substantial stream/control variation and all
outlying processes retained. See [benchmark samples and controls](packages/vretry-request/bench/results/README.md)
for exact times, process ranges and limits. The
[package README](packages/vretry-request/README.md) records retry counting,
cancellation, timeout semantics and intentional differences.

## vgoogle-auth-library

An independent implementation of Google Auth 11.3.2's backend application contract
replaces the former upstream runtime and declarations. It covers ADC discovery,
service-account JWTs, authorized-user refresh, Compute metadata, ID tokens,
impersonation, authenticated requests/fetch, emulator credentials and Storage
signing. Its four dependencies and their runtime trees are VPM packages.

JWT caches distinguish claims and scope boundaries, invalidate rotated credentials
and isolate returned headers. Forced exchanges coalesce; key-file issuers are
supplied before signing, invalid expiry values reject, and revocation uses a POST
body with correct promise/cache lifecycle. OAuth refreshes cannot overwrite newly
assigned credentials. Failed refreshes can retry. Authentication retries preserve
caller options, stop after one replay and exclude consumed Node/Web streams.
Compute ID-token audiences preserve embedded query delimiters that upstream loses.
Strict ID-token verification and private default debug messages are retained.
Universe discovery falls back to `googleapis.com` when ADC is unavailable, as
upstream does; authenticated operations still reject missing credentials. The
integration gate now uses an empty ADC directory and a local metadata endpoint,
so a developer's credential file cannot conceal this regression.
[Universe lookup measurements](packages/vgoogle-auth-library/bench/universe-results/README.md)
record the changed method independently.

Twenty-nine focused tests, public comparisons against 11.3.2, and real Firebase
Admin, Storage and Firestore/GAX callers validate the contract on Node and Bun.
Fresh npm/Bun archive and TypeScript 7 consumers pass. The historical 545-test
suite now runs against upstream only; it is not claimed as replacement coverage.

AWS/workload identity/executable providers, downscoping, GDCH, interactive OAuth
and browser authentication are not implemented. Unsupported providers reject
explicitly; there is no live-cloud deployment claim. See the
[package contract](packages/vgoogle-auth-library/README.md) and
[isolated benchmark evidence](packages/vgoogle-auth-library/bench/results/README.md).

Measurements recorded before the universe-discovery follow-up, with one pinned
2,048-bit RSA fixture, show
OAuth2 construction taking 83.6% less time on Node and 78.9% on Bun. New-audience
JWT signing improves 33.8%/13.7%, forced stubbed exchanges 33.4%/13.5%, and ID-token
verification 47.2%/19.2%. Cached JWT headers retain a Node cost of 39 ns (343 to
382 ns, +12.3% paired) for isolation and credential validation; Bun improves 44.6%.
Local HTTP and cached project lookup have no established direction. The prior
shared-process reports are superseded; their historical results remain in Git.

## vgcp-metadata

Cloud metadata retrieval now uses `vgaxios`, `vgoogle-logging-utils` and
`vjson-bigint`, completing its runtime dependency tree with VPM packages.
Requests have a finite total deadline, response-byte limits, direct routing and
mandatory flavor verification. Detection accepts the first valid endpoint success
and cancels the loser. A quick DNS or IP failure cannot hide the other endpoint's
success. Redirect/body-limit/TLS failures are not retried; transient failures keep
bounded retries. No-response retry counts correctly honor zero.

Logs and returned Gaxios errors omit metadata bodies, request URLs, headers and
nested errors. Status codes remain available to Google Auth callers. Availability
results are shared within a host/configuration snapshot. Bulk reads validate all
entries first, bound concurrency, reject duplicates and use null-prototype output.
Residency heuristics no longer disable timeouts: on Google Cloud the default
deadline is 60 seconds rather than upstream's unbounded request, and 3 seconds
elsewhere. A 4-second metadata token response succeeds as it does upstream.

The 9.2.3 upgrade adds Fetch Headers/tuple input, Cloud Run Worker Pool detection,
bounded normalization of nested native-fetch/Bun errors, and the current DEBUG
logging namespace. Unknown failures in a raced endpoint cannot be hidden by a
normal network failure in the other. No runtime dependency was added.

Twenty-seven focused tests and all 77 current upstream entries pass on Node and Bun,
with documented adaptations for intentional timeout and diagnostic differences.
Google Auth 10.6.1/11.3.2 Compute tokens, project lookup, universe fallback and
status-dependent errors use the native-fetch VPM stack in local HTTP checks.
The older Google Auth integration remains covered. These are compatibility tests,
not production deployment or live-cloud validation.

Compared with current 9.2.3, Node HTTP JSON/text take 18.0%/15.6% less paired
time. Bun HTTP remains slower by 63.6%/33.9% (about 55/32 microseconds); these
complete paths include VPM’s additional bounds and lifecycle checks. Cached Node
availability adds about 0.64 microseconds for configuration-aware reuse. Stubbed
JSON and text processing improve on both runtimes.
[Full benchmark evidence](packages/vgcp-metadata/bench/results/README.md) includes
all samples, process variation and identical-upstream controls.

## vjson-bigint

The exact-number JSON codec removes `bignumber.js`. Immutable `ExactNumber`
values preserve decimal spelling and string conversion; native bigint mode
continues to serve CloudEvents. Arithmetic methods are intentionally absent.
Strict numeric/whitespace syntax, input/depth/number limits, exact forbidden-key
matching and source-free SyntaxErrors strengthen parsing. Per-call serialization
state handles reentrant callbacks, boxed values, cycles and well-formed surrogate
escaping; strings returned by a replacer cannot be injected as raw numeric JSON.

All 18 upstream tests run with explicit identity/error-message adaptations, plus
17 focused tests and 1,000 generated comparisons. Actual CloudEvents bigint parsing,
installed archives and public declarations pass on Node and Bun.

Metadata-object parsing takes 31% less time on Node and 32% less on Bun; native
bigint event parsing improves 52%/64%. Remaining costs include Node ordinary
serialization (+14%), bigint serialization (+30% Node/+15% Bun), and real Node
SyntaxErrors versus upstream plain-object throws (+235%, about seven microseconds).
Small-object Bun parsing is variable (+7% pooled paired change). These are
microbenchmarks, not application speed claims. [Full evidence](packages/vjson-bigint/bench/results/README.md)

## vgoogle-logging-utils

The dependency-free logging replacement emits standalone JSON from its default
structured backend, honors custom backends' public interface, preserves logger
identity and event sinks when switching backends, and returns the callable from
`.on()`. Disabled placeholders are inert. Sink failures are isolated without
printing their exception contents; each event tap still gets its own chance to run.
Filter snapshots are copied, explicit changes invalidate cached decisions, and
the debug adapter uses `enable()` instead of changing `NODE_DEBUG`.

All 20 focused tests, 17 unchanged upstream 2.1.1 entries and ten 0.0.2 entries
pass on Node and Bun. The old suite has one updated VPM expectation for explicit
backend activation. Each upstream suite has an empty entry; focused coverage
verifies the missing backend-replacement behavior. The internal upstream Temporal
helper is outside the exported API. Current upstream activation rules, the `true`
wildcard alias and structured stdout output are supported; the initial VPM version
used stderr for structured output and required the flag even with an explicit backend.

Against 2.1.1, formatted Node-style output takes 66% less time on Node 24 and 19%
less on Bun; disabled invocations take 85%/98% less. Default structured output
improves 1%/5%, and custom structured output 3%/7%. Node retains small costs for
isolated taps (+6 ns) and filtered backend calls (+4 ns). Cached lookup improves,
but its Node identical-upstream control differs by 12%, limiting precise claims.
Bun's tiny lookup/disabled-call timings are JIT-specific microbenchmarks.
[Full evidence](packages/vgoogle-logging-utils/bench/results/README.md) includes
three processes, controls and source hashes per runtime.

## vgtoken

`vgtoken` replaces gtoken 7.1.0 with two VPM dependencies, `vgaxios` and `vjws`.
It preserves Google auth's promise/callback methods and token getters while
coalescing concurrent forced refreshes, caching imported RSA keys, and preventing
older requests from overwriting newer configuration or clearing a newer flight.

Token data and claims are copied and frozen. Expiry must be a nonnegative safe
integer; absent expiry remains uncached. The issuer, RSA key, assertion audience
and issuance/expiry relationship are checked before sending. Credential files are
bounded regular UTF-8 files. Errors retain safe codes and HTTP status while
omitting transport configuration and arbitrary remote descriptions. Four exact,
documented Google signature/user/scope descriptions remain available when paired
with the expected OAuth code; unknown or decorated messages stay redacted.
Exchanges have a
30-second default deadline, a 1 MiB response limit, and no redirects. Per-waiter
cancellation preserves shared requests until the last waiter leaves. Revocation
uses a POST form body, cancels old refreshes, and preserves client configuration.
See the [package README](packages/vgtoken/README.md) for intentional API differences
and custom-transporter responsibilities.

All 39 focused cases and all 45 adapted upstream cases pass on Node and Bun.
The integration gate exercises google-auth-library 9.15.1's real authorization
and ID-token clients with verified assertions and a local HTTP server.

On Node 24, repeated signed refreshes take **52% less time** and cache hits **66%
less** than upstream; on Bun the reductions are **31%** and **75%**. The eight-call
forced-refresh workload takes 94%/91% less time because VPM shares one exchange.
Local HTTP refreshes take 32%/6% less time. Creating a fresh client for every
exchange remains **2.2% slower on Node**; Bun's +0.4% result crosses zero across
processes. These are package/local-server measurements, not Google service or
application latency claims. [Raw measurements and controls](packages/vgtoken/bench/results/README.md)
retain all paired rounds and source hashes.

## vextend performance follow-up

The merger now allocates cycle bookkeeping only when a nested record needs it.
Up to eight identities use a bounded list; larger graphs promote to a Map.
Finished parents need no traversal frame, and primitive values avoid object
classification. Ordinary new target fields skip a redundant ownership check;
proxy targets retain the original trap order. Symbols, inherited-target
isolation, cycles, aliases, getter ordering and deeply nested inputs remain
covered by 16 focused tests and 90 upstream assertions on Node and Bun.

The [paired report](packages/vextend/bench/results/README.md) includes a verbatim
previous-VPM snapshot for a direct before/after comparison. Node operation times
fall 12% for shallow fields, 29% for flat deep merges, 22% for HTTP options and
12% for 50 nested records. Bun's flat and larger deep cases fall 33% and 10%;
its shallow and HTTP-option cases are inconclusive because of process/control
variation. Relative to upstream, Node HTTP options still take 10% more paired
time and shallow merging remains over twice as costly. The package retains
correctness work that upstream does not perform. The vgaxios report below was
also refreshed with this implementation; application-wide gains are not claimed.

## vnode-fetch and vgaxios

The Google HTTP client targets Gaxios 8.3.2. `vgaxios` uses native fetch by
default and lazily selects `vnode-fetch` for Node agents, proxies, client
certificates and `compress: false`. It has three direct VPM dependencies and
uses native UUID generation; the is-stream dependency is gone. `vnode-fetch` removes the
legacy URL subtree while retaining Fetch 2’s Node-stream contract and the
legacy text conversion method through lazily loaded `viconv-lite`.

The transport validates size/deadline/redirect settings, includes pool queue time
in the request deadline, rejects premature response closure, preserves bytes
from reused producer buffers, and cleans up cancelled or failed streams without
losing keep-alive reuse. Cross-origin redirects strip credentials even when only
the destination port changes. Request/header and body-consumption timeouts are
separate phases; manually consumed response streams remain caller-owned.
Both timeout types carry `ETIMEDOUT`, including when the transport timer fires
before a metadata caller's own timer.

The client snapshots defaults and plain error state, honors default limits,
keeps query parameters before fragments, preserves falsy and byte-view bodies,
and encodes native FormData. Multipart headers are validated before lazy upload
streams start. Retry settings and counts are checked, expired budgets prevent
another attempt, and backoff is cancellable. One-shot streams are not replayed.
Native requests have one deadline covering headers and body consumption,
including successful streams. Each retry has a fresh signal; the original caller
signal still cancels backoff. Custom adapters/fetch implementations and decision
callbacks must honor their cancellation contracts. Proxy TLS never receives destination client
certificates; owned agents have an explicit disposal method.

**Verification:** 23 Fetch and 33 client focused tests, 214 Fetch upstream tests
and 133 applicable Gaxios 8 tests on Node and Bun, real consumer HTTP/proxy
integration, public declarations and installed archives. Google Auth 10.6.1 and
11.3.2 perform real OAuth refresh/authenticated request flows against local
servers. The two conditional Fetch skips, three upstream-specific Gaxios
exclusions and intentional expectation changes are recorded in the
[compatibility fixture](scripts/google-http-conformance/README.md).

Another 24 caller checks cover Gaxios 7.1.3 and 8.3.2 with VPM and published
node-fetch 3.3.2 on Node 24 and Bun. Native Fetch probes confirm ordinary request
support and explicitly check the differences in agents, streams and bounds.
This evidence supports the Gaxios upgrade, not an unrestricted Fetch 3 alias.

**Performance:** [Fetch results](packages/vnode-fetch/bench/results/README.md)
and [client results](packages/vgaxios/bench/results/README.md) retain all paired
samples, three fresh processes, controls and source hashes. Against Fetch 2.7.0, refreshed Bun
JSON/gzip/streamed-POST medians take 14%/7%/9% less time. Node HTTP changes range
from about 1% less to 1% more time, within process/control variation. Safe
32-chunk body collection costs 4.53 → 7.64 µs on Node and 4.69 → 7.59 µs on Bun.
These Fetch measurements do not compare native Fetch or Fetch 3.

The current client report compares Gaxios 8.3.2's installed default against
VPM's native fetch default, with separate explicit Node-agent rows. The client
uses the modern Headers, URL and Response interfaces, preserves AIP error
causes, and redacts copied failures only after the last retry. Its native wrapper
retains redirect and byte-limit checks that raw native fetch does not provide.
Node default JSON GET/POST take 22%/11% less paired time, while multipart takes
8% more. Copying constructor defaults adds 0.51/0.26 microseconds on Node/Bun.
Bun ordinary HTTP differences mostly overlap process/control variation; its
agent JSON/gzip paths take 16%/18% less time. See the report for all controls.

## vhttps-proxy-agent

Replaces `https-proxy-agent` 7.0.6 with HTTP CONNECT transport through HTTP and
HTTPS proxies. Its two direct dependencies are `vagent-base` and `vdebug`; the
complete external tree also includes `vms`. This preserves the upstream direct
count while moving the transport entirely onto VPM packages.

CONNECT headers have a configurable 16 KiB cumulative limit, including interim
responses. Fragmented input is scanned once and joined only at a complete header
block, avoiding repeated prefix copying. Strict status/field validation preserves
Latin-1 values in prototype-free maps. Informational responses are skipped, all
successful 2xx responses establish a tunnel, and bytes coalesced after successful
headers are returned to the tunnel. For plain-HTTP destinations they are returned
once the request owns the socket: Bun 1.4.4's HTTP agent destroys a socket with
buffered data when it assigns it to a queued request, so returning them earlier
made a queued request open new tunnels without end.

A configurable 30-second connection deadline closes the real pending socket.
Request cancellation, agent destruction and parser errors also release it and
allow queued work to continue. Proxy TLS settings remain separate from the
origin's verification policy and SNI. Validated header providers are not mutated;
reserved headers are handled case-insensitively. Configuration snapshots isolate
caller mutations. Debug/error text excludes credentials and proxy header content.
Failed CONNECT responses use an isolated replay stream that discards destination
writes, preserving credential isolation on both runtimes.

**Verification:** 36 focused tests and all 18 pinned upstream cases pass on Node
24 and Bun. The upstream control also passes all 18 with the same TLS fixture
updates. The integration gate routes real HTTP/TLS tunnels and `gaxios` through
the new agent. Packed archives verify dependencies, exports and TypeScript
consumers. The [API guide](packages/vhttps-proxy-agent/README.md) records limits,
configuration changes, failed-response replay boundaries and older-version scope.

**Performance:** the [paired benchmark report](packages/vhttps-proxy-agent/bench/results/README.md)
records all 14 cases, three processes and an identical-upstream control per runtime.
Fragmented parsing is substantially faster; strict validation and configuration
snapshots retain costs for single-chunk parsing and construction. Full request
measurements include the VPM base class and native HTTP/TLS transport.

## vagent-base

Targets `agent-base` 9.0.0, retains 7.1.4 coverage, and keeps zero dependencies and
native HTTP/TLS socket pools. Subclasses still return a socket or delegate agent
synchronously or through a promise. The consumer gate exercises `vhttps-proxy-agent` in place of
`https-proxy-agent` 7.0.6, including the actual `gaxios` consumer.

Failed, cancelled and timed-out connects release their reserved pool slots and
resume queued work. Queued connector callbacks keep the originating async context.
Destroying the agent settles active and queued requests, and sockets returned
after cancellation are destroyed. Invalid results and delegation cycles fail
explicitly. A configurable 30-second default deadline applies while a connector
promise is pending; it does not cover the queue, socket handshake or response.

Structural delegates with `addRequest()` no longer need native Agent inheritance.
Their method is read once and dispatched with the correct receiver; throwing
getters or methods settle the request and release queued work. Cancellation
ignores late shared delegates without destroying them. VPM retains CommonJS and
named ESM exports alongside upstream 9's ESM API.

Configuration is snapshotted and validated. Modern runtimes use structured call
sites for automatic HTTP/HTTPS inference without calling custom error formatters.
Body collection supports exact typed-array windows and UTF-8 strings, copies
before producers can reuse chunks, and offers an explicit byte limit. JSON
rejects malformed UTF-8 without including response contents in the error.

**Verification:** 36 focused tests, all 16 current and 15 older pinned upstream
cases on Node and Bun, published http-proxy-agent 9.1.0 ESM caller checks, older
proxy/client integration, self-contained declarations, and installed archive
consumers. The [API guide](packages/vagent-base/README.md) documents compatibility,
limits and the older-runtime stack fallback. The older
callback-style agent-base 6 callers remain outside its compatibility claim.

**Performance:** the [current paired benchmark report](packages/vagent-base/bench/results/README.md)
compares agent-base 9.0.0 on Node 24/Bun, with three fresh processes and controls
per runtime. Node HTTP keep-alive and fresh synchronous connections take about
7%/8% less time. Bun fresh synchronous connections take 14% more and structural
delegation 20% more; other transport results vary substantially. Construction
adds 390/165 ns on Node/Bun, while byte snapshots and sanitized JSON failures
retain documented costs. This is a compatibility and lifecycle improvement,
not a claim of uniformly faster execution. The older 7.1.4 measurements remain
available separately without relabeling their samples.

## vjwks-rsa

Replaces `jwks-rsa` 4.1.0 with one direct dependency, `vdebug`, instead of six.
The 3.2.2 compatibility suite remains passing.
Native public-key import replaces `jose`; private cache and limiter implementations
replace `lru-memoizer`, `lru-cache` and `limiter`. Self-contained declarations remove the runtime
`@types/jsonwebtoken` dependency. The complete external runtime tree is `vdebug`
and `vms`.

Concurrent signing-key lookups share one pending endpoint fetch/import, including
requests for different IDs. Frozen key records export PEM once and cache positive
lookups with bounded LRU retention and monotonic expiry. The rolling-minute
limiter counts actual endpoint attempts and rejects immediately when exhausted.
Neither failed lookups nor whole completed key sets are cached, so key rotation
remains observable after a lookup expires or a new ID is requested.

HTTP retrieval bounds response bytes and key counts, validates UTF-8/JSON,
rejects incomplete responses and enforces a deadline even while a server keeps
streaming. Imported keys require canonical encodings, correct coordinate lengths,
public signing purpose and matching algorithm families. Duplicate usable key IDs
reject the set; empty IDs remain distinct from missing IDs. Middleware adapters
check token/key algorithm agreement and settle error hooks once, including thrown
errors and rejected promises. Canonical field checks inspect unused base64url bits
directly instead of decoding and re-encoding fields before native import.

The [API guide](packages/vjwks-rsa/README.md) documents limits, immutable options,
zero-age cache behavior and other deliberate compatibility changes. Custom fetcher
byte limits and cancellation remain the caller's responsibility. Node supports
all tested key families; Bun 1.4.0 rejects native secp256k1 and Ed448 JWK imports,
which are skipped with explicit capability tests.

**4.1 upgrade:** opt-in stale-key fallback keeps a fixed monotonic deadline and
never caches an old result as fresh. A controlled comparison reproduces upstream
4.1.0 serving a key past its fallback deadline; VPM retries and rejects there.
Each stale return invokes its hook, including safe rejection of async hook
failures. Invalid/oversized responses and local policy failures cannot invoke
fallback. secp256k1/ES256K remains a documented native Node extension beyond 4.1.

**Evidence:** 47 focused tests pass on Node and Bun. The
[pinned upstream suites](scripts/jwks-conformance/README.md) pass all 96 current
and 88 legacy JavaScript cases against VPM and stock controls on both runtimes,
with one timeout-code adaptation and no skips. Actual Firebase Admin 14.5.0
JWKS and App Check callers check signatures, claims, cache reuse, rotation,
missing keys and outage recovery, with observed VPM calls. That SDK disables
jwks-rsa's cache in favor of its own six-hour cache. The existing integration gate
retains Admin 12.7.0 and `vjsonwebtoken` key resolution. Installed npm/Bun archives
check CommonJS, ESM and TypeScript 7 without ambient platform types.

**Performance against 4.1.0:** the [current report](packages/vjwks-rsa/bench/results/4.1.0/README.md)
retains three fresh processes and an identical-code control per runtime, with
fifteen cases, twelve paired rounds, fixed warmups, raw samples and source hashes.
The [3.2.2 report](packages/vjwks-rsa/bench/results/README.md) remains historical.

| Operation | Node 24 time change | Bun time change |
| --- | ---: | ---: |
| Client construction | −93% | −88% |
| Cached Promise / callback lookup | −99% / −98% | −90% / −87% |
| Fresh RSA / EC import and PEM export | −38% / −16% | −11% / approximately flat |
| Eight concurrent local HTTP key misses | −88% | −85% |
| Firebase Admin 14 JWKS refresh | −22% | −8% |
| Firebase Admin 14 cached signature verification | Unchanged within noise | Unchanged within noise |

The prior Node RSA and missing-key regressions against 3.2.2 do not appear against
4.1.0; this changes the upstream baseline, not VPM's importer. Cached verification
remains dominated by JWT work and bypasses JWKS retrieval. Admin's six-hour cache
makes key refresh occasional, so these refresh gains do not imply a per-request
application speedup. Nanosecond repeated-PEM results are too small and unstable on
Bun to support a practical improvement claim.

## vjsonwebtoken

Replaces `jsonwebtoken` 9.0.3 with two direct dependencies, `vjws` and `vms`,
in place of ten. The seven Lodash helpers and legacy semver feature gates are
removed. Native crypto remains responsible for signing and verification.

The implementation validates finite `iat`, `exp`, `nbf`, clocks and tolerances;
honors zero timestamps and zero maximum age; rejects malformed algorithm and
issuer lists; and makes RegExp audience checks repeatable without changing the
caller's `lastIndex`. Signing snapshots own properties and rejects top-level
payload serialization hooks. UTF-8 applies to object JSON and verified payloads.

Callback signing uses a direct operation and one next-tick completion. Claim
conflicts cannot report an error and then continue to return a token. Key
resolvers receive independent headers, use snapshotted options and complete only
once. An explicit signing algorithm must match the serialized header. Unsigned
tokens require explicit `none` and no key; bypassing asymmetric key validation is
unsupported. The [API guide](packages/vjsonwebtoken/README.md) records intentional
compatibility changes, including strict claim types and callback error timing.

**Evidence:** 35 focused tests on Node and Bun cover all 12 signed algorithms,
malformed inputs, time boundaries, key confusion, native import formats,
CryptoKeys, mutation and callback behavior. The
[upstream conformance suite](scripts/jwt-conformance/README.md) passes 512 cases
on Node and 509 on Bun, with three restricted-RSA-PSS import cases pending only
on Bun. Eleven expectation changes implement documented corrections; the original
skipped unsigned callback case is enabled. The runner preserves the original
archive and records Bun's EC fixture encoding adaptation. The HTTP/authentication
integration gate and installed npm/Bun archives also exercise the replacement.

**Performance:** the [harness](packages/vjsonwebtoken/bench/compare.cjs) compares
upstream, upstream using VPM dependencies, and the new implementation. Three fresh
processes per runtime use twelve balanced rounds; identical-code controls, all
samples and source hashes are retained in the
[complete report](packages/vjsonwebtoken/bench/results/README.md).

| Operation | Node 24 time change | Bun time change |
|---|---:|---:|
| HS256 sign / verify with string secret | −66% / −74% | −55% / −55% |
| HS256 callback sign / resolver verify | −73% / −76% | −60% / −56% |
| RS256 / PS256 verify, warm public PEM | −48% / −48% | −30% / −28% |
| ES256 verify, warm public PEM | −22% | −8% |
| HS256 sign / verify, 64 KiB JSON | −18% / −37% | −31% / −36% |
| Decode complete token | −40% | −50% |
| RS256 / ES256 verify, uncached PEM Buffer | +3% / +3% | −7% / −3% |
| PS256 verify, uncached PEM Buffer | +32% | −3% |

Ordinary HMAC keys avoid a failed asymmetric import on each operation. A private
cache holds at most 16 complete public PEM strings of at most 16 KiB each; mutable
buffers, private PEM, certificates and shared secrets are not cached by input
identity. Native key metadata is weakly held. Cold RSA-PSS retains `vjwa`'s
modulus-length validation cost, also visible in the bridge. No correctness guard
was removed to improve the result.

Node HMAC verification with an existing KeyObject remains 10% faster than
upstream but 14% slower than the bridge (about 0.49 µs) with VPM's additional
option/claim validation. Controls range from −4.5% to +3.1% on Node and −5.4% to
+18.1% on Bun; Bun's largest control variation is callback signing. Small changes
are uncertain, and the report includes per-process results. These measurements
are operation timings, not application throughput claims.

## vjws

Replaces `jws` 4.0.1 with one runtime dependency, `vjwa`. Native Buffer operations
remove `safe-buffer`; the complete external runtime tree is now that single VPM
package. JWT claims and authentication policy remain the caller's responsibility.

**Verified changes:** UTF-8 headers preserve non-ASCII key IDs, raw byte payloads
retain their exact bytes and view offsets, and empty payloads/secrets work across
sync and stream APIs. Signing selects the algorithm from the exact serialized
header, avoiding mismatches from getters or `toJSON`. Verification requires an
explicit algorithm matching the header, exactly three canonical compact segments
and a valid UTF-8 JSON object header. Unknown critical extensions and unsupported
unencoded-payload modes are rejected. `decode`/`isValid` remain unauthenticated
operations, and malformed JWT JSON still throws when decoded.

Stream inputs copy chunks on receipt and concatenate once, replacing upstream's
repeated copying of the entire accumulated body. Native readable outputs support
cancellation and async iteration; legacy upstream stream inputs also work.
Source errors, premature closes, invalid chunks and optional per-input byte limits
settle once and clean up owned listeners. Manual completion waits for both inputs.
Two private, bounded header caches reuse validated metadata and serialized headers;
decoded objects are always fresh, and payloads/keys are not cached by this package.

**Verification:** 50 focused cases plus all 31 upstream cases against each
implementation (112 package tests) pass on Node 24 and Bun. The original upstream
test source is retained; the runner's native key generation, assertion adapter
and one structurally valid input substitution for its invalid-key test are
documented in [provenance](packages/vjws/PROVENANCE.json). The integration gate
exercises all 12 signed algorithms through real `jsonwebtoken`, including its
callback API and Unicode headers, plus Google `JWTAccess` signing. Installed npm
and Bun archives are checked through CJS, ESM and TypeScript consumers.

**Performance:** the [follow-up harness](packages/vjws/bench/followup.cjs) compares
upstream `jws`+`jwa`, `vjws` at `adc9cb4`, and the optimized implementation. Both
VPM variants use the same `vjwa`. Twelve rounds use all six orders twice; three
fresh processes per runtime and identical-code controls retain every sample and
source hash. The [summary](packages/vjws/bench/summarize-followup.cjs) verifies
current hashes and reproduces the results. The [initial comparison](packages/vjws/bench/results/README.md)
remains available to distinguish inherited crypto costs.

The optimization removes source-stream Writable/pipe intermediaries while keeping
native public inputs and output. A lazy 64 KiB scratch buffer is cleared after
validation; Node uses checked byte counts, while Bun keeps exact round trips for
its different decoder behavior. Header metadata and common parsing paths avoid
unnecessary work. The new differential checks cover every byte value, wide
character aliases, scratch-block boundaries, shared/paused streams and key forms.

Paired elapsed-time changes on Node 24.22.1/Bun 1.4.0, macOS arm64:

| Workload | Node vs before | Bun vs before | Node vs upstream | Bun vs upstream |
| --- | ---: | ---: | ---: | ---: |
| Stream sign, one tiny chunk | −32% | −35% | −22% | +5% |
| HS256 verify, 64 KiB | −10% | −4% | +18% | +20% |
| HS256 verify, varying header | −3% | −9% | +9% | −2% |
| Decode 64 KiB | −16% | −2% | −66% | −63% |
| Stream sign, 256 KiB in 1,024 chunks | −33% | −9% | −90% | −95% |

The remaining large-token validation costs roughly 11 µs on Node and 15 µs on Bun;
upstream verification skips these encoding checks. Varying-header verification on
Node still adds about 0.26 µs for validation and parsing. Tiny-stream overhead is
removed on Node and reduced to about 5% on Bun. Uncached Node RSA/EC PEM verification
remains 7–8% slower and PSS about 40% slower; these costs are inherited from `vjwa`.
Key matching and exact PSS signature length remain enforced.

Controls span −4.7% to +1.5% on Node and −5.2% to +13.4% on Bun. Small differences
and the smaller Bun improvements should be read cautiously. Unchanged Bun signing
measured a +10.8% paired difference against before with similar pooled medians;
no new signing improvement is claimed. All samples, including noisy crypto cases,
are retained in the [complete follow-up report](packages/vjws/bench/results/followup/README.md).
The [API guide](packages/vjws/README.md) documents compatibility boundaries. These
measurements do not establish application throughput.

## vjwa

Replaces `jwa` 2.0.1 with zero runtime dependencies. Native `Buffer`,
`timingSafeEqual` and ECDSA P1363 signatures remove `safe-buffer`,
`buffer-equal-constant-time` and `ecdsa-sig-formatter` from this package's tree.
Those packages can still exist under other upstream callers.

**Verified changes:** canonical signature encodings reject padding, whitespace,
alternate alphabets and nonzero unused bits. Signing enforces key families and
the correct P-256/P-384/P-521 curve; verification rejects mismatches. RSA-PSS uses
digest-length salts. Exact byte views honor offsets and lengths. Factory results
have independent public containers, and key-import options are read without
mutation. No cryptographic algorithm is implemented in JavaScript.

WeakMaps reuse validated native key operations. A bounded cache stores at most
16 complete public PEM strings of at most 16 KiB each. Private PEM, mutable
buffers and import options are parsed on each call. Callers can prepare native
KeyObjects once to avoid repeated import costs without adding a private-key cache.

**Coverage:** 40 focused tests plus all 65 upstream tests against each of the
original and replacement implementations, totaling 170 cases on Node and Bun.
They include OpenSSL interoperability, RFC 7515 Appendix A vectors, removed/added
RSA signature zero prefixes across all six RSA/PSS algorithms, and
1024/2050/4096/8192-bit modulus sizes. The shared
consumer gate adds all 12 signed JWT algorithms and tampering through
`jws`/`jsonwebtoken`, plus offline Google `JWTAccess` signing. Archive/type checks
cover npm/Bun installations and CJS/ESM consumers without ambient platform types.

**Compatibility:** malformed ECDSA lengths now return `false`. Wrong signing
key families/curves throw; mismatched verification keys return `false`. Byte
views are bytes rather than JSON objects. Extractable CryptoKeys and native key
import options are supported; non-extractable CryptoKeys are rejected. Bun's
native inability to import restricted RSA-PSS keys remains visible; ordinary
RSA keys work for PS256/384/512. Upstream's explicit `none` operation, JSON input
coercion and runtime-accepted key sizes remain. Algorithm allowlists, key-strength
policy and JWT claim validation remain caller responsibilities. The
[API guide](packages/vjwa/README.md) records these boundaries and test adaptations.

**RSA follow-up, 2026-10-28:** the dominant uncached Node cost was reading
`asymmetricKeyDetails` on every newly imported RSA key. A native diagnostic
measures import alone at 12.09 microseconds, import plus key type at 12.48, and
import plus key details at 26.49. Bun's corresponding times are 2.44, 2.47 and
2.51 microseconds, explaining why the original regression was specific to Node.

Ordinary PKCS#1 verification already checks the modulus-sized signature in native
crypto. Removing the duplicate metadata lookup preserves that check. RSA-PSS
still gets an explicit length check: Node's native verifier can accept a valid
PSS signature after its leading zero is removed. Oversized RSA strings also get
an explicit length check before decoding; inputs on the metadata-free path decode
to at most 768 bytes. Native decode/encode round trips retain exact canonical
base64url checks. Key-family validation, PSS restrictions, import errors and the
16-entry public cache remain. No private-key or mutable-buffer cache was added.

The [follow-up harness](packages/vjwa/bench/rsa.cjs) compares unmodified upstream,
a frozen `c3bc17f` implementation and the new code on Node 24.22.1/Bun 1.4.0,
macOS arm64, Apple M1 Pro. It measures 24 operations plus the native diagnostic:
12 rounds cover all six variant orders twice; three fresh processes give 36
paired observations per operation. Separate identical-code controls, source
hashes and every sample are retained in [eight reports](packages/vjwa/bench/results/rsa).
The [summary](packages/vjwa/bench/summarize-rsa.cjs) reproduces the values and
checks the frozen/current source hashes with `--verify-current`. Negative changes
mean faster; percentages use paired ratios, not ratios of independently pooled
medians. The native diagnostic row is not a package before/after comparison. The complete
earlier run is retained in `initial-fixtures/`; the
[report notes](packages/vjwa/bench/results/rsa/README.md) explain the untimed
test-fixture correction that prompted a rerun with final source fingerprints.

| Operation | Node vs upstream | Bun vs upstream |
| --- | ---: | ---: |
| RS256 verify, uncached PEM Buffer | +6.9% | −1.0% |
| RS256 verify, rotating PEM cache misses | +6.6% | −0.5% |
| RS384 / RS512 verify, uncached PEM Buffer | +5.2% / +6.1% | −0.8% / −0.7% |
| RS384 / RS512 verify, rotating PEM cache misses | +7.8% / +8.3% | +3.2% / +1.8% |
| RS256 verify, warm PEM cache | −49.9% | −27.7% |
| RS256 verify, KeyObject | −0.7% | −6.6% |
| PS256 verify, uncached Buffer / rotating PEM | +37.3% / +41.0% | +0.8% / +1.6% |
| ES256 verify, uncached Buffer / rotating PEM | +6.3% / +7.5% | +1.1% / +0.0% |
| RS256 sign, private PEM | +0.2% | −0.3% |
| HS256 sign / verify, KeyObject | −6.8% / −7.2% | −18.3% / −11.6% |

Node RS256 Buffer verification falls from **61.98 to 45.99 microseconds**
(upstream 43.40); rotating PEM falls from **62.71 to 47.03 microseconds**
(upstream 43.89). These are **25.7% and 25.1% faster than previous VPM**, respectively.
The three Buffer reports show +5.0%, +6.5%, +7.4% against upstream; rotating
reports show +5.6%, +7.7%, +6.5%. Across all three RSA hashes, uncached verification
improves 25–26.5%. The remaining 2–4 microseconds of RSA overhead has not been
eliminated; VPM still imports a key explicitly and validates the key family and
canonical signature. The rotating corpus uses 20 encodings of one public key,
not a deployed key-rotation workload.

**Remaining costs and variation:** uncached PS256 retains its metadata check and
its Node cost; ES256 retains curve validation. Neither is improved materially by
this change. Identical-code controls span −4.4% to +2.7% on Node and −4.8% to
+5.0% on Bun, so small differences are not robust wins. Bun RS256's warm PEM case
is +0.2% against previous VPM, and its rotating case is +1.0%. One Bun RS384
KeyObject report is +30.4% against upstream versus −7.7%/−7.6% in the other two;
the aggregate is −6.8%. All observations are retained. These local operation
timings do not establish deployed authentication throughput or startup performance.

<details>
<summary>Initial measurements before the RSA optimization (2026-10-28)</summary>

**Initial performance:** Node 24.22.1 and Bun 1.4.0 on macOS arm64. Each of
42 workloads has three fresh-process reports, ten alternating pairs per report
(30 pairs total), plus an identical-code control per runtime. Outputs are retained
and checked, and all samples remain in the [eight raw reports](packages/vjwa/bench/results).
The [summary script](packages/vjwa/bench/summarize.cjs) reproduces paired medians,
per-report changes and calibration values. Negative percentages mean faster.

| Operation | Node change | Bun change |
| --- | ---: | ---: |
| Factory creation | −81.7% | −93.8% |
| HMAC signing, KeyObject, HS256/384/512 | −7.7% to −12.6% | −12.2% to −22.9% |
| HMAC verification, KeyObject, HS256/384/512 | −5.4% to −13.1% | −6.7% to −21.1% |
| HS256 sign / verify, string secret | −13.4% / −9.5% | −13.1% / −11.4% |
| RS256 / PS256 verify, warm PEM cache | −49.9% / −48.9% | −28.8% / −26.0% |
| ES256 sign / verify, KeyObject | −2.7% / +2.5% | −7.2% / −0.6% |
| ES256 verify, warm PEM cache | −18.3% | −3.5% |
| RS256 / PS256 / ES256 sign, private PEM | +2.3% / +1.8% / +4.8% | −0.1% / −0.1% / −3.7% |
| RS256 verify, uncached PEM Buffer | +44.5% | −0.8% |
| RS256 verify, rotating PEM cache misses | +43.8% | +2.3% |
| ES256 verify, uncached PEM Buffer | +7.9% | +0.9% |
| ES256 verify, rotating PEM cache misses | +8.6% | +1.7% |
| HS256 sign / verify, 64 KiB | −1.3% / −1.9% | −1.3% / −2.3% |

**Original costs:** Node's uncached RS256 PEM verification increases from
43.07 to 62.25 microseconds with a Buffer, and from 44.32 to 64.54 microseconds
when cycling 20 PEM encodings beyond the 16-entry cache. Explicit native key
import and metadata validation add work absent from upstream's direct verification
path. ES256's corresponding costs increase by about 7 microseconds. Prepared
KeyObjects avoid repeated import; the retained reports show their separate costs.
The rotating corpus uses different encodings of one public key to force cache
misses, not a deployed key-rotation workload.

RSA/PSS signing with KeyObjects and larger-curve ECDSA operations are generally
within 1% of upstream. Node RS512 verification is +2.3%, and mismatched RS256/ES256
signature verification is +2.5%/+1.4%; all remaining cases are retained in the
reports. Factory creation saves roughly 0.16 microseconds on Node and 0.10 on Bun,
so its large percentage should not be read as an application-wide speedup.

Identical-code paired medians range from −5.0% to +2.0% on Node and −4.3% to
+4.1% on Bun across workloads. These are calibration observations, not confidence
intervals; small changes need caution. One Node ES256 private-PEM report reversed
direction (−22.1%, versus +4.9%/+4.4% in the other two), and Bun HS256 verification
also varied between reports. No samples were discarded. These are local operation
benchmarks, not deployed authentication throughput or startup measurements.

</details>

## vfunctions-framework

An independent runtime implements HTTP, CloudEvent and legacy event handlers,
registration, CLI loading, logging and testing with five direct VPM dependencies.
The request-local cancellation path preserves the server's keep-alive timer
when the connection is reused. Event callbacks capture their invocation
context even when the runtime leaves the process-wide domain unset.

The [verification record](packages/vfunctions-framework/test/verification.json)
covers 65 local tests, both upstream suites (105 for 5.0.2 and 106 for 5.0.5)
and 246 HTTP and six startup cases per runtime. The
[request measurements](packages/vfunctions-framework/bench/README.md)
include launch-order controls and identify where the 5.0.2 control fails on Bun.
See the [API guide](packages/vfunctions-framework/README.md) for compatibility
and timeout semantics.

## vread-package-up

Replaces `read-package-up` 11.0.0 for raw manifest reading with **zero external
dependencies**. Functions Framework 5.0.2 requests `normalize: false` when
choosing CommonJS or ESM. The pinned upstream branch declares three dependencies
and installs 20 distinct transitive packages, including declaration-only
packages; normalization and rich diagnostics are imported even in raw mode.

This is an intentional API simplification: **raw metadata only, behind a
required `normalize: false`**. Omitting it throws rather than handing a caller
written for upstream's normalizing default different field values. npm metadata normalization and normalized-result
types are not provided. Callers that rely on normalized fields need a separate
normalization step. No automatic replacement of those callers is claimed.

The implementation validates inclusive ancestor boundaries, checks opened file
descriptors before reading, closes them on success/failure, propagates filesystem
errors and rejects invalid UTF-8 or non-object manifests. Error messages identify
the path and reason without exposing manifest contents. There is no parsed-result
cache, and symlink-following boundaries are lexical rather than a sandbox.

The 51 package tests include both unchanged upstream lookup tests and additional
error, filesystem-race, boundary, Unicode and concurrency checks. Integration
adds 122 upstream comparisons in raw mode plus three real framework loader cases.
Archive consumers cover CommonJS, ESM and TypeScript 7. The
[API guide](packages/vread-package-up/README.md) documents the compatibility
boundary and the benchmark method.

The Bun optimization uses a fatal UTF-8 decoder for manifests of at least 4 KiB
and overlaps parsing with descriptor closure. It still waits for cleanup before
settling and preserves read/close-error precedence. No result cache or blocking
I/O is introduced. All original correctness checks remain.

Three sequential benchmark processes per runtime on Node 24.22.1/Bun 1.4.0
(macOS arm64, 2026-10-28) compare upstream, the previous VPM implementation and
the optimization in all six execution orders. Bun’s 66 KB async read takes
**10–16% less time than the previous VPM implementation** (aggregate 149.34 →
132.90 µs), but remains 14–30% slower than upstream. Small adjacent reads remain
**30–49% slower than upstream**; this is a partial improvement. The descriptor
check and explicit cleanup require separate async operations, while upstream’s
path-based reader bundles opening, reading and closing in its native read.

The larger sync Bun median improves (68.35 → 55.85 µs), but one run regresses,
so no consistent gain is established. Bun’s short malformed async case costs
1–12% more than the previous VPM build. Node’s larger sync case costs 2–4% more
than the previous build while remaining about 75% faster than upstream.
Directory skipping still costs 14–16% more than upstream on Node and 82–90%
more on Bun. [The full report](packages/vread-package-up/README.md#benchmarks)
records all cases and raw samples.

Import plus first async read still takes about **93% less time on Node and
66–70% less on Bun than upstream**, excluding process launch with a warm OS
filesystem cache. Aggregate medians are 26.44 → 1.95 ms and 19.69 → 6.39 ms.
These are reader measurements, not full application startup.

## vminimist

**Consumer and baseline:** minimist 1.2.8 parses startup arguments in Functions
Framework 5.0.2. Both implementations have zero runtime dependencies. VPM includes
its own declarations and retains the familiar CommonJS/ESM default function API.

**Corrections:** own-property dictionaries accept names such as `toString` without
inherited configuration collisions. Overlapping aliases form complete groups,
boolean aliases handle `=false` correctly, and dotted boolean classification uses
the full name. Reserved `_`/`--` arrays and prototype-navigation paths cannot be
written through options. Parsing snapshots arguments/configuration before
callbacks and does not modify caller-owned defaults. Large positional tails avoid
variadic argument limits; ordinary flat options skip dotted-path machinery.

**Boundaries:** malformed inputs/configuration are rejected explicitly. Inherited
options are ignored; structural path collisions throw. Opaque default objects
retain their identity and must be copied before caller mutation. Numeric values
still use JavaScript Number semantics; uppercase exponent E is additionally
recognized. [The API guide](packages/vminimist/README.md) details these changes.

**Verification:** 61 unchanged upstream tests plus 23 local regression tests run
on Node and Bun. Coverage includes 5,000 generated comparisons, deep paths, long
alias chains, large argument tails, getters and inherited setters. Six startup
scenarios run through the actual Functions Framework option parser with minimist
replaced. npm/Bun six-file archives pass CJS/ESM and TypeScript 7 consumer checks.

**Performance, 2026-10-28:** three fresh Node 24/Bun processes with ten alternating
samples per case. Functions Framework argument parsing takes **28–30% less time
on Node** and **48–52% less on Bun**; simple long flags take **46–51% / 62–63% less**.
Node dotted/alias cases have mixed results. Validating and snapshotting a
1,000-argument `stopEarly` input takes **15–23% more on Node** (4.23 → 4.86 µs),
while Bun takes **30–35% less**. [The full report](packages/vminimist/README.md#benchmarks)
retains all cases, samples and hashes. These are parser-call measurements, not
full startup or HTTP throughput results.

## vcors

**Baselines:** cors 2.8.5 and 2.8.6. Firebase Functions uses this middleware for
origin policies and OPTIONS handling. The comparison fixture now pins 2.8.6;
vcors replaces it before Firebase loads. Runtime dependencies drop from two
(`object-assign`, `vary`) to one (`vvary`); the per-request options copy is removed.

**Correctness:** static options/arrays are validated and snapshotted once.
Global and sticky RegExp policies have private state and stable decisions;
cyclic arrays fail explicitly and deep arrays use iterative traversal. Callback
providers settle once, including reentrant callbacks, while downstream exceptions
retain their propagation. Dynamic allow/deny decisions vary by Origin. Reflected
request headers are echoed as cors echoes them, refusing only characters a header
cannot carry, before CORS writes; inherited fields are ignored, and
middleware-generated empty preflights clear transfer/trailer/encoding conflicts.

**Boundaries:** empty allowed-header strings disable reflection; static policy
mutations require new middleware or an options delegate. Flags/statuses/max ages
have explicit contracts. Wildcard-plus-credentials behavior is preserved rather
than silently expanded to reflected origins. CORS does not authorize the handler
or remove grant headers written by earlier middleware. See the
[package API and differences](packages/vcors/README.md).

**Caller specialization:** known Vary field names can be written directly when
no header exists, and exact matches/wildcards need no merge. Other existing Vary
values go through vvary's merge, with captured values and method receivers.

**Verification:** 39 upstream tests run with unchanged assertions, plus 30 local
regressions on Node and Bun. Tests cover descriptor/getter snapshots, regex state,
large/deep/cyclic policies, callback errors and duplication, cache variation,
invalid headers and real HTTP framing. The shared Functions Framework/Firebase
gate covers these paths on both runtimes. npm/Bun six-file archives pass CJS/ESM
runtime and TypeScript 7 consumer checks without ambient platform types.

**Performance:** three fresh processes on Node 24 and Bun compare both upstream
versions with vcors, retaining raw samples and hashes. Against cors 2.8.6,
origin-reflecting GETs take **30–33% less time on Node** and **59–61% less on Bun**;
reflected-header preflights take **22% / 37–38% less**. A 250-origin allowlist
takes **87% / 85–86% less**. The [full report](packages/vcors/README.md#benchmarks)
also records setup costs: configured factory creation is 16 → 702 ns on Node
and 18 → 536 ns on Bun; construction plus one GET is 55–56% / 1–14% slower.
Callback denial does additional cache-header work (83 → 213 ns / 175 → 212 ns),
and Bun's default factory is about 4 ns slower in the aggregate. These component
measurements include synthetic HTTP objects; they are not HTTP throughput results.

## vfinalhandler

Independent final HTTP responder targeting **finalhandler 2.1.1**, built entirely
on independently implemented VPM dependencies. Separate response ownership,
preparation and delivery preserve guarded completion, request draining, framing
corrections, header snapshots, error logging and HTTP/2 behavior. Error header
objects are now read once before draining.

[31 local tests](packages/vfinalhandler/test/handler.test.cjs), 480 ordinary
comparisons and [106 original acceptance cases](scripts/finalhandler-conformance/README.md)
pass on Node and Bun. The original suite's four HTTP/2 reason-phrase skips remain;
no assertions are changed. [Current isolated full-stack benchmarks](packages/vfinalhandler/README.md#performance)
show faster long 404s but slower short/error responses. Historical shared-process
numbers are retained separately. No application throughput or security claim;
consumer release and adoption remain separate.

## vee-first

Independent first-event coordinator targeting **ee-first 1.1.1**. A flat ledger
owns subscriptions, validated and snapshotted before registration. Settlement
clears callback/subscription references before reentrant cleanup. Duplicate events,
late newListener insertion, deferred assignment and idempotent cancellation retain
VPM's existing fixes. Removal hooks cannot prevent attempts to detach the remaining
competitors; registration errors survive secondary rollback errors.

[26 local tests](packages/vee-first/test/first.test.cjs), including 500 generated
upstream comparisons, and [all 8 original acceptance cases](scripts/ee-first-conformance/README.md)
pass on Node and Bun without adaptations. [Isolated benchmarks](packages/vee-first/README.md#verification-and-performance)
show a 6 ns Bun cancellation overhead; other changes are unestablished beyond
control/process spread. Consumer release and
application adoption remain separate.

## von-finished

Independent HTTP completion runtime targeting **on-finished 2.4.2**. A WeakMap
owns per-message completion coordinators; linked callback queues preserve each
registration's async context. Resources are destroyed on success, exceptions and
registration rollback. Uses independent vee-first event races, retains deferred
socket cleanup, and now prefers writableEnded over deprecated finished, as current
upstream does. The callback API, tri-state state query, error propagation and
upstream upgrade/CONNECT conventions remain intact.

[29 local tests](packages/von-finished/test/finished.test.cjs) and [all 45 original
acceptance cases](scripts/on-finished-conformance/README.md) pass on Node and Bun.
Actual Express/Functions Framework callers and exact npm/Bun archives are checked.
[Isolated benchmarks](packages/von-finished/README.md#verification-and-performance)
show about 29% less time for eight queued callbacks on Node; other changes are
unestablished beyond control/process spread. No application speed or memory claim.
Consumer release and application adoption remain separate.

## vparseurl

Independent request URL parsing/cache runtime for the current **1.3.3** contract.
One private weak request record owns separate current/original URL slots. Frozen
requests work, middleware cache properties are ignored, mutable results cannot
change the private raw keys, and `clear(request)` discards both slots. Parsing
publishes only after success. Missing inputs invalidate just their own slot.

Origin-form paths use delimiter-based decomposition; built-in `node:url` preserves
legacy fallback semantics. Mutable `Url` fields still support serve-static redirects.
No upstream npm runtime is retained. Existing intentional differences remain:
non-string current URLs are rejected and request cache fields are unsupported.

**Evidence:** 50 tests including all 18 unchanged upstream tests, 131,072 UTF-16
path/query comparisons, 2,000 generated cases, isolated cache/getter failures,
real HTTP callers and installed npm/Bun TypeScript consumers.
[Current isolated-process benchmarks](packages/vparseurl/bench/README.md) include
first requests, cache reads, rewrites and both URL slots. Private caching still
has a cost; no universal or application-throughput speedup is claimed. Historical
shared-process measurements are kept separately. Release/adoption remain pending.

## vencodeurl

Independent runtime targeting encodeurl **3.0.1**, with its current named string
API and an explicit `vencodeurl/legacy` entry for existing HTTP callers. Unsafe
runs are bounded and valid escapes/surrogate pairs remain intact at boundaries.
The 24 local tests and all 33 upstream cases pass on Node and Bun, including
10-million-character inputs. Original tests are retained without assertion changes.

The earlier fixes against 2.0.0 (truncated escapes, adjacent invalid/valid escapes
and consecutive unpaired surrogates) are now also present upstream. They are
preserved correctness, not claimed exclusive advantages. Arbitrary input
coercion is intentionally confined to the legacy entry. Isolated benchmarks
replace the old shared-process claims; see the [package performance notes](packages/vencodeurl/README.md#performance)
and [verification record](scripts/encodeurl-conformance/verification.json).
Release and adoption remain pending.

## vescape-html

Independent table-driven runtime targeting **escape-html 1.0.3**. Consecutive
entities are emitted directly; native search skips literal spans without match
arrays. All five entities, unmatched surrogates, double escaping and default-hint
input coercion are preserved. No upstream escaping defect is claimed.

[19 tests](packages/vescape-html/test/escape.test.cjs) cover every UTF-16 code unit,
generated strings, reentrant conversion and million-character inputs. The pinned
upstream source has no test suite; its unchanged implementation is the differential
control alongside an independent character mapper. The [verification record](scripts/escape-html-conformance/verification.json)
includes actual HTTP callers and fresh npm/Bun archive installs.

[Isolated benchmarks](packages/vescape-html/README.md#performance) replace the old
shared-process claims. Helper-call measurements do not establish a request-level
speedup. Release and adoption remain pending.

## vstatuses

**Independent implementation:** the root now targets statuses 3.0.0’s named
message/code data and predicates. Attributed reason-phrase data includes 104,
Content Too Large (413) and Unprocessable Content (422). All tables remain frozen
and prototype-free; this deliberately differs from upstream’s mutable data.

**HTTP compatibility:** `vstatuses/legacy` preserves the complete 2.0.2 callable,
phrase and flag contract for Express, send, finalhandler and http-errors. Strict
three-digit strings still reject malformed numeric prefixes. Current predicates
exclude deprecated redirect 305; the legacy flag table retains it. Existing HTTP
constructors and response bodies do not silently change with the data upgrade.

**Evidence:** [focused tests](packages/vstatuses/test/status.test.cjs),
[35 current and 23 legacy upstream cases](scripts/statuses-conformance/README.md),
and [isolated measurements](packages/vstatuses/bench/README.md). Current-suite
adaptations only cover the two intentional immutability guarantees.

## vms

**Correctness:** `ms(-1500, { long: true })` changes from `'-1 seconds'` to
`'-2 seconds'`. Negative half-unit rounding mirrors positive rounding, and plurals
follow the rounded magnitude. Invalid-type errors no longer call `JSON.stringify`
on arbitrary values, avoiding `toJSON()` side effects and serialization failures.
Declarations distinguish parsing's possible `undefined` from formatting's string.

**Compatibility:** retains unit aliases, the 100-character parse limit, ordinary
positive formatting, and upstream year/week definitions. Negative half-unit
rounding intentionally differs. Invalid types and non-finite numbers now produce
a stable `TypeError` instead of upstream's variable serialization-based errors.

**Independent implementation:** duration parsing now uses an explicit bounded
character scanner and alias lookup. The formatter preserves the VPM rounding
corrections. All 49 original tests pass unchanged, alongside 10 focused tests
and generated grammar coverage.

**Performance:** isolated processes show lower parsing time in the measured
Node cases and compact/bare Bun cases. Node short formatting remains about 5 ns
slower; other formatting differences are not established beyond control noise.
No application-level speedup is claimed.

**Evidence:** [focused tests](packages/vms/test/ms.test.cjs),
[upstream conformance](scripts/ms-conformance/README.md), and
[isolated measurements](packages/vms/bench/README.md).

## vdebug

**Matching and consistency:** compiles wildcard filters into literal chunks when
configuration changes. Readonly `names`, `skips`, and `namespaces` snapshots keep
cached logger decisions consistent; `enable()` updates the configuration.
Changing a logger's namespace refreshes its cached enablement. Elapsed differences
use a monotonic clock while `curr` and `prev` retain wall-clock timestamps.

**Dependencies and types:** uses `vms`, with no separate types package required.
Node's terminal capabilities replace the optional-peer `supports-color`
lookup, so incidental installed packages cannot change the chosen palette.

**Compatibility:** retains namespace patterns, exclusion precedence, formatting
hooks, sinks, extensions, Node inspection options, and browser storage/console
behavior. Direct filter mutation is unsupported. Invalid types fail explicitly;
enabled overrides accept boolean/null. Elapsed time is monotonic, color detection
can differ, and private upstream `src/*` imports are not exported.

**Independent implementation:** logger state, percent-token dispatch and both
terminal/browser adapters are now independently written. Existing VPM-owned
wildcard compilation is retained. Palette values remain compatibility data.

**Performance tradeoff:** isolated-process measurements retain matching gains,
and enabled calls without I/O take about 35–36% less time. Ten-pattern
configuration still costs 73% more on Node and 264% more on Bun. No application
throughput, terminal I/O or memory improvement is claimed.

**Evidence:** [focused tests](packages/vdebug/test/debug.test.cjs),
[16 upstream cases and real Chrome checks](scripts/debug-conformance/README.md), and
[isolated measurements](packages/vdebug/bench/README.md). Non-string `enable()`
rejection is the sole upstream assertion adaptation. The complete HTTP/SDK
integration gate exercises the rewritten helpers under Node and Bun.

## vhttp-errors

Independent native-Error allocation, constructor registry and argument/property
policy replace the retained runtime. One dependency, `vstatuses/legacy`, preserves
http-errors 2.0.1 names and phrases; the four upstream helper dependencies remain
unneeded. Strict integer 4xx/5xx normalization, matching status fields, protected
property keys, own enumerable properties, subclass prototypes and public stack
boundaries are retained. Genuine cross-realm Errors now retain identity and
prototype; a spoofed error tag is not accepted.

The original 53-case suite passes with four explicit expectations for the existing
300→500 policy. Node uses upstream’s one `util.isError` skip; Bun runs all cases.
Thirteen focused tests include 800 generated factory shapes. Isolated factory
creation is about 29% lower in the measured case; direct named constructors still
cost about 107 ns more on Bun. Other changes are not consistently established.

[Implementation and API](packages/vhttp-errors/README.md),
[conformance evidence](scripts/http-errors-conformance/README.md), and
[measurements](packages/vhttp-errors/bench/README.md).

## vetag

Independent implementation targeting **etag 2.0.0** with current SHA-256/base32
validators and an explicit `vetag/legacy` SHA-1/hex entry. Existing HTTP callers
retain their tag values. Current inputs include every ArrayBuffer view; both
entries preserve strict metadata validation, bigint sizes and cross-realm Dates.
Genuine cross-realm Uint8Arrays are also supported; getters are read once.

[10 local tests](packages/vetag/test/etag.test.cjs), [32 current acceptance cases](scripts/etag-conformance/README.md),
exact archives and actual HTTP callers verify behavior. One upstream expectation
is deliberately adjusted: invalid Date metadata throws instead of emitting NaN.
[Isolated benchmarks](packages/vetag/README.md#performance) replace the historical
shared-process figures. Release/adoption remain pending.

## vfresh

Independent runtime targeting **fresh 3.0.0**: response-getter `fresh`,
`preconditionFailed` and `allowsRange`, with HTTP-date parsing and strong/weak
validator rules. `vfresh/legacy` keeps Express/send's existing header-object,
Date.parse and cache-control behavior. Current upgrades do not silently alter
existing 304 handling.

Strict ETag characters, quoted commas, full-list validation and linear scans
remain. [204 upstream cases](scripts/fresh-conformance/README.md) run on Node and
Bun; six expected booleans change to preserve those stricter tag rules. No tests
are excluded. [15 local tests](packages/vfresh/test/fresh.test.cjs), actual HTTP
callers and fresh archives check both APIs and TypeScript consumers.
[Separate current/legacy benchmarks](packages/vfresh/README.md#performance)
replace old shared-process claims. Release and adoption remain pending.

## vrange-parser

The runtime is independently written against range-parser 2.0.0. It retains valid ranges alongside malformed/unsatisfiable status bits, validates complete decimal syntax without unsafe arithmetic, and provides public formatting and stable combining. Unlike upstream's parser, range units must be HTTP tokens. Public combining rejects unsafe or sparse input and captures getter values once.

Express and send explicitly import `/legacy`, preserving their existing result arrays, error codes and strict whole-header rejection. All 117 current upstream tests pass on Node/Bun, with 14 local tests, 5,000 mixed-header comparisons, a 2,000-case byte-set model, HTTP callers, packed installs and TypeScript consumers.

[API and compatibility](packages/vrange-parser/README.md), [isolated-process measurements](packages/vrange-parser/bench/README.md). Earlier mixed-process measurements are historical and superseded.

## vmime-db

**Data integrity and provenance:** keeps all 2,522 upstream records byte for byte,
with a pinned source commit and checked SHA-256 digest. The runtime database,
records, and extension arrays are frozen. Null prototypes prevent inherited
names from appearing as data. Types explicitly allow missing keys and fields.

**Compatibility:** values and extension ordering match 1.54.0. Shared mutations,
record prototype methods, and the direct `db.json` package subpath are no longer
supported. Customization uses separate copies. The package adds no runtime
dependencies and makes no claim that its unchanged MIME assignments are better.

**Evidence and costs:** five tests verify complete data equality, provenance,
schema, immutability, and customization isolation. First-extension reads were
slower (13 → 15 ns on Node; 8 → 14 ns on Bun). Initial loading includes freezing
work; startup measurements and a manual data-update procedure are documented.
[Provenance, API, and measurements](packages/vmime-db/README.md).

## vmime-types

**Independent runtime:** lookup, table construction and header scanning are now
written in house, targeting mime-types 3.0.2. The attributed mime-db 1.54.0 data
is unchanged. All 1,239 preferred extensions and defaults for 2,522 types match
upstream; integer ranking preserves its current preference and tie order.

**Preserved correctness improvements:** valid headers recognize whole charset
parameter names case-insensitively, including quoted values and escapes.
`CHARSET=ascii` does not cause a duplicate default; `note="charset"` does not
suppress one. Malformed headers retain the established Express-compatible
recovery. Tables, extension arrays and exports remain immutable. Native named
ESM exports now share identity with CommonJS exports.

**Evidence:** 47 upstream tests unchanged on Node and Bun; 14 package regressions,
4,000 generated paths, all mappings and types, 60,000 comparisons per runtime
against the prior VPM implementation, actual HTTP callers and installed archives.
[Current isolated benchmarks](packages/vmime-types/bench/README.md) supersede the
older mixed-process numbers and record parameterized-header and startup costs.
[API and provenance](packages/vmime-types/README.md). Built, not released.

## vsend

**HTTP behavior:** strong `If-Match` comparison handles quoted commas and
precondition precedence. `If-Range` requires an exact strong ETag or equal
modification date. Ranges apply only to GET and otherwise-200 responses, so HEAD
reports full length. Conditional non-GET requests can return 412 instead of 304.
Weak default stat tags remain weak and cannot satisfy strong comparisons.

**Delivery and options:** watches completion before filesystem work, handles
read errors before application stream hooks, stops after hooks finish a
response, and detects premature closure and short reads. Generated responses
remove conflicting framing headers. Supported options are validated and copied,
including inherited values required by Express; unrelated filesystem options
are not forwarded. Index candidates obey the dotfile policy, and non-regular
filesystem objects are rejected before opening.

**Compatibility and limits:** empty GETs do not open a file stream; a sender can
be piped once. Root validation remains lexical, symlinks are followed, and
stat/open are separate operations. Dates retain existing parsing and metadata
resolution limits. This is not an atomic file snapshot or a filesystem jail.

**Independent runtime:** ordered filesystem lookup, response planning and guarded
delivery replace the retained `send` runtime. Previously VPM-authored validator
rules remain. The rewrite also supplies Content-Range before custom 416 error
handlers and ignores late reader errors after response completion; both new
regressions fail against the old implementation.

**Evidence and performance:** 30 focused tests and all 139 upstream cases pass
on Node and Bun, with two exact strong-validator assertion adaptations and no
skipped cases. Serve-static, Express, Functions Framework/Firebase and installed
archive checks exercise real callers. The [current isolated-process measurements](packages/vsend/bench/README.md)
include a follow-up removing duplicate work and using native completion events.
Short runs are nearer upstream; longer runs still show Node HEAD around 9% and
Bun 304 around 13% higher. Neither clears the process-control variation reliably.
No broad speedup is claimed. The runtime is built; release and app adoption
remain separate. [API and compatibility](packages/vsend/README.md),
[conformance evidence](scripts/send-conformance/README.md).

## vserve-static

**Configuration and redirect isolation:** snapshots supported options and arrays
at middleware construction, validates configuration before requests, and retains
inherited option support. Directory redirects format a copy of the parsed URL,
preserving its shared cache and allowing frozen cached results. Mounted paths and
queries retain their original redirect behavior.

**Response correctness:** redirects and 405 responses clear incompatible framing
and stale representation headers. HEAD redirects explicitly omit body bytes.
Completed or disconnected responses are left alone; partial responses are not
overwritten by a 405. Missing or unparseable URLs follow the selected
400/fallthrough policy. Errors after file selection and server errors still
reach `next(error)`.

**Independent runtime and evidence:** middleware configuration, request policy and
response construction are now independently implemented over `vsend`. Nineteen
focused tests cover option snapshots, cached redirects, framing, error ownership,
multiple roots, HTTP/2 and completion during lookup. All 92 original upstream
cases pass on Node and Bun with no assertion changes; the test server falls back
to `String(error)` when Bun's filesystem errors have no stack, identically for
upstream and VPM. Matching upstream root diagnostics removes two Express-suite
adaptations. Shared caller and exact archive checks verify actual integration.

**Performance:** the [isolated complete-stack benchmarks](packages/vserve-static/bench/README.md)
cover GET, HEAD, 304, ranges, directory redirects, 405 and missing files. Neither
speedups nor regressions clear process-control variation consistently. The
runtime is finished; consumer release and application adoption remain separate.
[Full API and compatibility notes](packages/vserve-static/README.md).

## vcontent-type

Independently implemented **3.1.1** parse/format and type/token slice validators,
retaining 2.1.0 behavior for existing Express, body-parser, type-is and negotiator
callers. Direct null-prototype parameter maps prevent cross-result interference;
strict arguments and bounded validators avoid coercion and invalid offsets.
Formatting reports generic errors without echoing input. Lenient extraction,
first-value wins, absolute comma offsets and mutable results are preserved.

**Evidence:** 18 local tests include 20,000 generated header comparisons,
3,000 round trips, every UTF-16 code unit for validators and long/repeated fields.
The original 3.1.1 suite passes 127 cases on each runtime, with five documented
error-message-only adaptations and no skips. Unadapted VPM passes 122/127;
upstream controls pass all 127. Exact HTTP archives verify the actual dependency
closure, module identity, types and HTTP callers. [Record](scripts/content-type-conformance/verification.json).

**Performance:** separate-process current-upstream comparisons show plain 4 KiB
quoted values about 20× faster on Node and 12× on Bun; ignored large duplicates
about 21×/13× faster. Some short parses retain overhead (43–69% on Node), and the
quoted-comma Accept case is about 2.2× slower on both runtimes. Dense escapes
remain 34%/14% slower. Controls and mixed/unestablished results are included;
no general throughput gain is claimed. [API, measurements and provenance](packages/vcontent-type/README.md).

## vmedia-typer

Independent **2.0.0** ASCII scanner/formatter, with an explicit `legacy` entry for
1.1.1 callers. Current bare types reject outer whitespace; the adapter preserves
outer spaces and null suffixes. Both preserve round trips for empty/punctuation
suffixes and enforce the 127-character combined subtype limit. Nonstring values
are never coerced; errors omit input text.

14 local tests include every UTF-16 code unit and 20,000 round trips. The original
37-test current suite passes on Node/Bun with one documented empty-suffix
adaptation and no skips. [Record](scripts/media-typer-conformance/verification.json).
Separate-process benchmarks include controls and hashes; performance varies by
operation/runtime and no application speedup is claimed. [API and results](packages/vmedia-typer/README.md).

## vtype-is

Independent **3.0.0** compiled matching, lookup hooks and parameter normalization,
plus an explicit independently written **2.1.0 legacy adapter** for Express and
body-parser. Current matching returns the original configured key or `undefined`;
the adapter preserves the older null/false/string and wildcard return contracts.
The current entry loads only `vcontent-type`; the MIME tree is loaded by the adapter.

Own parameter values are required, preventing inherited values from satisfying a
constraint. ASCII validation precedes case folding, matching is case-insensitive,
and only own headers and decimal Content-Length strings indicate a body. Existing
VPM validation improvements remain covered.

All **311 original upstream tests** pass on Node and Bun with no adaptations or
skips; 21 focused tests include 40,000 generated current/legacy comparisons.
[Verification](scripts/type-is-conformance/verification.json) records packed callers
and integration. Isolated-process benchmarks show mixed results: several current
Bun matches improve, while Node matching, parameter matching, compilation and
legacy wildcard/suffix paths remain slower. The [full table](packages/vtype-is/README.md)
retains absolute timings and control variation, without an application speed claim.

## vnegotiator and vaccepts

**Negotiation correctness:** vnegotiator reads quality values exactly as
negotiator does (`parseFloat`, with an absent or empty `q` meaning 1), because
real clients send weights such as Java `HttpURLConnection`'s default `q=.2`.
Language, charset and encoding entries accept any nonempty value, and
`*/subtype` media ranges are honored. More matching media parameters now mean greater specificity; exact zero
exclusions are respected. Charset labels compare without case, while other
parameter values compare exactly and parameter `*` is literal. Equally weighted
and specific duplicate entries keep their earliest header position.

**Wrapper behavior:** vaccepts preserves extension aliases and first-original
return values. Like accepts, an empty Accept header is treated as absent.
Absent headers still validate offers, skipping unknown
extensions and malformed names. Its read-only `headers` view stays coherent
with the request used by its negotiator after header replacement. Both packages
read own lowercase header fields, accept string-array fields, avoid coercion,
and freeze their exports and method prototypes.

**Compatibility:** these target the actual consumer versions, negotiator 1.1.0
and accepts 2.0.0. They preserve callable/new-able constructors, Express-facing
methods, aliases, list/selection returns, encoding identity rules and upstream's
language fallback. The latter is not full RFC 4647 lookup. The generic parameter
parser remains tolerant: quoted numeric weights and first duplicate parameters
are retained. Exact parameter values, own-header rules, invalid offers and the
read-only headers view are documented changes. Both complete dependency trees consist of existing VPM packages, with
the same counts as upstream.

**Evidence:** independently written runtimes now pass all 253 active negotiator
and 32 accepts upstream tests unchanged on Node 24/Bun (three upstream skips).
Twenty-six local tests cover 27,000 generated comparisons. The shared
246-request HTTP gate tests all
Express `req.accepts*()` methods and `res.format()`. Installed archives are
tested with npm, Bun, Node CJS/ESM and TypeScript 7, including public declarations
without platform types. Baseline source files, digests and licenses are retained
as test-only fixtures.

**Performance:** one parse per offered value and streaming singular selection;
plural calls rank their complete result. New isolated-process benchmarks replace
the earlier mixed-process figures. See the
[negotiator record](packages/vnegotiator/bench/README.md) and
[accepts record](packages/vaccepts/bench/README.md), including raw samples,
source hashes, identical-source controls and all remaining regressions. These
microbenchmarks do not establish application throughput gains.

## vbytes

Independent implementation of **bytes 3.1.2**, used for string limits by
`vraw-body` and `vbody-parser`. Common integer sizes are read directly from
the input without a regular expression or substring allocation. Decimal sizes
round down exactly after scaling, using at most 50 digits for big-integer work.
Both readers accept 1,023 bytes and reject 1,024 for `0.99999999999999999999kb`.

Missing input returns `null`. Malformed supplied limits throw so a bad value
cannot silently become an unlimited body or a truncated integer prefix.
This includes hexadecimal strings, trailing junk, and invalid units.
Formatting validates own options, inserts separators literally and trims
trailing zeros even after an internal zero. See [the contract](packages/vbytes/README.md).

[Tests](packages/vbytes/test/verification.json) run 30 upstream cases against
each implementation with explicit expectations for the differences above,
12,000 rational comparisons and 30,000 formatting comparisons.
[Isolated benchmarks](packages/vbytes/bench/README.md) show 75.5% less time
on Node and 63.3% less on Bun for common string limits. Fixed-decimal formatting
took 20.8% longer on Node. Exact fractional petabyte parsing took 18.4% longer
on Bun. These timings measure individual operations.

## viconv-lite

Independent codecs target iconv-lite 0.7.3. The archive includes a generated
alias catalog, MIT character tables and no runtime dependencies. UTF-16/32
detectors copy their pending input. GB18030 and Big5 decoders retain
supplementary characters and combining pairs at chunk boundaries. A GB18030
pointer beyond U+10FFFF now produces one replacement character. EUC-JP encoding
resolves duplicate mappings by byte order, including three-byte extensions.

The [verification record](packages/viconv-lite/test/verification.json) covers
all 414 names, 81 single-byte tables, multibyte decoding, reverse mappings
and intentional compatibility differences. The [benchmarks](packages/viconv-lite/bench/README.md)
separate whole-buffer conversion from the split JSON path used by HTTP readers.

## vraw-body

The independent 3.0.2 reader snapshots binary chunks during delivery, so an
input buffer can be reused without changing earlier bytes. It checks native
view sizes before storage or decoding and caps the initial length hint at
64 KiB. Early length mismatch, byte limit precedence, callback context and
cleanup after aborts are covered on modern streams. The original suite has
three documented differences involving legacy emitters and length errors.

[Compatibility](packages/vraw-body/README.md) · [Tests](packages/vraw-body/test/verification.json) · [Measurements](packages/vraw-body/bench/README.md)

## vqs

The 6.17.2 implementation uses a separate field pass and path merge, with
private overflow metadata for sparse and mixed arrays. An encoded bracket
assignment inside a redirect URL remains part of the value. The serializer
uses native UTF-8 escaping and explicit format rules. Both validate numeric
limits before processing input. No runtime dependencies are required.

The [checks](packages/vqs/test/verification.json) include 6,200 deterministic
parses, every UTF-16 code unit in three formats and installed HTTP callers.
[Isolated measurements](packages/vqs/bench/README.md) show lower times on both
runtimes for repeated conflicts and Unicode serialization. Isolated surrogate
repair takes 16% more time on Node and 25% more on Bun.

## vexpress

The application/request/response/view runtime is independently implemented against
Express **5.3.0**. Atomic settings/handler registration, safe header objects,
exact binary windows, coherent HTTP framing, frozen options, descriptor-preserving
startup and once-only view completion are retained. **1,261 Node acceptance tests**,
**1,255 Bun tests** (six upstream runtime limits), **47 local groups**, **105 framework
tests per runtime** and unchanged Functions Framework/Firebase HTTP/callable paths
pass. Exact packed installs are checked on npm/Bun.

[Current benchmarks](packages/vexpress/bench/README.md) use isolated processes,
balanced implementation order and identical-source controls. Earlier startup and
three-way figures apply to the retired implementation. This is a completed package
runtime. Publication and application adoption remain separate steps.

## vrouter

Independent **Router 2.3.0** implementation: request-local matches (including frozen
layers), ordered route inspection, parameter and middleware diagnostics tracing,
async-store propagation, URL restoration and isolated RegExp state. Registration
is atomic, handler arrays flatten iteratively, and then getters are read once.

The current upstream suite passes **884 tests on Node** and **883 on Bun**, with the
same one `OPTIONS *` server limitation as upstream. **55 local regression groups**
and historical Router 2.2.0 tests are retained. [Current isolated-process benchmarks](packages/vrouter/bench/README.md)
replace the historical three-way speed claims. Release/adoption are separate.

## vdepd

Independent, dependency-free implementation of **depd 2.0.0**. Express 5.3.0
uses direct warnings for redirect arguments. Router 2.3.0 uses them for
promise-like parameters and handlers. Deprecation sites and callers both
participate in deduplication. The warning policy and history stay private.

The wrapper uses a Proxy to preserve constructors, statics and receivers without
generating source code. An inherited data write leaves sibling instances alone.
Function properties report their owner by default, and wrapping avoids reading
custom name getters. Node retains the enclosing location of anonymous evaluated
code. Bun's stack capture restores the runtime hooks in a `finally` block.

[Verification](packages/vdepd/test/verification.json) includes both controls,
all 89 upstream Node cases per target and the documented Bun stack differences.
Repeated direct calls took 8.5% less time on Node and 14.6% less on Bun.
Factory time increased 7.5% and 10.4% respectively. Suppressed function
calls cost 92 ns versus 15 ns on Bun due to the constructor-preserving Proxy.
See the [package contract](packages/vdepd/README.md) and
[isolated measurements](packages/vdepd/bench/README.md).

## vpath-to-regexp

Independent, dependency-free runtime for the **8.4.2 routing contract** used by
Router 2.3.0 and Express 5.3.0. Optional alternatives are expanded in order;
a new planner derives capture constraints from literal separators and segment
boundaries, then emits regexes and capture keys. The existing VPM span parser,
isolated token snapshots, own-property generation, validated codecs and lossless
name serialization remain in place. No upstream executable code is loaded.

**Verification:** 365 groups, the full original data corpus, 8,000 generated token
grammars, the retained 4,000 route/input comparisons, UTF-16 name/encoding checks
and adversarial paths. Exact regex source, flags and capture order agree with the
8.4.2 control. The unchanged Router/Express suites pass, and the complete offline
backend gate passes 246 HTTP checks plus SDK/caller checks on Node and Bun.
Fresh/frozen npm/Bun installs of the 40-package HTTP closure run all 467 current
regression/corpus groups, HTTP/callable adapters and TypeScript 7 consumers.

**Version boundary:** upstream 9.0.1 changes capture splitting, trailing separators
and empty-value generation. It was reviewed, but silently moving Express's
8.4.2 dependency to those semantics would change routes. The package README and
provenance record that deliberate compatibility boundary. Version 9 also includes
name-stringification fixes previously present in VPM; those are no longer claimed
as differences from the latest upstream major.

[Current process-isolated benchmarks](packages/vpath-to-regexp/bench/README.md)
include balanced order, identical-source controls and all raw samples. Historical
shared-process results are retained separately. These are component measurements,
not application throughput. Consumer publication and adoption remain separate.

## vproxy-addr

Express uses this package to select the client behind trusted proxies. The
compiler takes a snapshot of the configured networks, merges overlapping
ranges and searches a separate set of intervals for each address family.
Mapped addresses participate in IPv4 policies. Short mapped prefixes grant
no trust. A custom predicate still receives the original hop text and index
in socket-first order.

[Tests](packages/vproxy-addr/test/verification.json) include all 88 original
cases on both stacks, independently checked prefix boundaries and a 518-rule
policy with duplicates and gaps. See the [compatibility notes](packages/vproxy-addr/README.md)
for zero prefixes and validation, and the [measurements](packages/vproxy-addr/bench/README.md)
for separate compilation, lookup and selection results.

## vipaddr

The address parser supports the legacy forms used by proxy-addr and the
2.5.0 API. Each address stores one or four private 32-bit words. CIDR matching
counts shared high bits. Numeric prefix bounds are checked before matching,
and user-provided iterators cannot redirect a CIDR tuple. Only IPv6 addresses
with the mapped marker are converted to IPv4.

[Verification](packages/vipaddr/test/verification.json) includes all 67
upstream cases on both implementations, round trips and independent subnet
arithmetic. The [contract](packages/vipaddr/README.md) lists the intentional
differences and the shared range data. [Benchmarks](packages/vipaddr/bench/README.md)
measure parsing, classification and address operations.

## vforwarded

Express reads `req.ip` and `req.ips` through `vproxy-addr`. The parser reads
the own, lowercase header once and chooses the socket before falling back to
the connection. It skips empty entries, trims HTTP spaces and tabs, and keeps
opaque text inside each entry. A single entry goes straight into the result.
For longer lists only the header entries are reversed in place. The caller
decides which hops to trust.

[Verification](packages/vforwarded/README.md) covers the original nine cases,
29,531 generated header strings and a loopback Express trust test.
[Benchmarks](packages/vforwarded/bench/README.md) cover absent and populated
headers, short and long chains and the legacy transport fallback.

## vonce

Express supplies the same callback to the listening and error paths. `vonce`
consumes its callback before invoking it. Reentrancy, a later server error or
a synchronous exception cannot trigger another call. Frozen wrappers still
work, and callback decorations cannot spoof the result. Strict wrappers keep
their original diagnostic even if a caller tries to overwrite `onceError`.

[Verification](packages/vonce/README.md) includes all four original cases,
the intentional read-only difference and 1,000 generated comparisons.
[Benchmarks](packages/vonce/bench/README.md) separate construction from cached
calls. Read-only status accessors have a measurable cost at creation.

## vmerge-descriptors

The independent 2.0.0 runtime captures own string and symbol keys before any
write, then reads descriptors one at a time. This preserves getters without
invoking them, respects overlapping typed-array views and skips keys deleted by
earlier definitions. A proxy sees one ordered enumeration. With overwrite
disabled, preserving a destination key also avoids the source descriptor trap.

VPM Express uses this general path for proxy sources and unusual prototype
chains. Ordinary app creation uses its own specialized copy path.
[Verification](packages/vmerge-descriptors/README.md) covers seven upstream
cases, 19 local tests and eight Express startup cases. The
[process benchmarks](packages/vmerge-descriptors/bench/README.md) measure the
helper directly.

## vcookie-signature

The independent 1.2.2 implementation keeps the Express signed-cookie format,
including Unicode, dots, binary keys and valid empty strings. It validates
the 43-character base64 suffix, including the padding bits, before decoding.
Both correct and incorrect canonical tags use native timing-safe comparison
of two 32-byte digests. Payload hashing still scales with input length.

[Tests and compatibility](packages/vcookie-signature/README.md) cover the five
original cases, 1,000 generated comparisons, a known-answer HMAC vector,
mutable keys, alias rejection and both package entry styles.
[Isolated benchmarks](packages/vcookie-signature/bench/README.md) compare the
actual upstream 1.2.2 implementation with VPM in separate processes.

## vvary

Independent implementation of vary 2.0.0's named parse/format/append/response APIs. The explicit `/legacy` entry keeps Express/CORS's callable API, rejection of empty string fields and falsey-header handling. Parse exposes existing malformed list members; append validates new names and rejects header values Node cannot send. Array accessors are captured once, wildcard shortcuts cannot bypass validation, and no-op merges avoid redundant response writes.

All 78 current upstream tests pass unchanged on Node and Bun. Local tests cover 3,000 current and 2,000 legacy generated comparisons, prototypes, controls and accessors; HTTP callers and fresh/frozen archives validate the adapters. Large-list merging uses set membership. Small-case overhead remains and is reported alongside the gains.

[API and compatibility](packages/vvary/README.md), [isolated-process measurements](packages/vvary/bench/README.md), [provenance](packages/vvary/PROVENANCE.json). Earlier mixed-process measurements are superseded.

## vcookie

Independent implementation of cookie **2.0.2**'s four APIs plus **0.7.2**'s
Express-facing parse/serialize contract. The legacy adapter retains attribute
coercion and encoding; current serialization keeps explicit types and expiration
years 1601–9999. Both retain safe ages, isolated maps, single-read attributes and
intrinsic Date handling. Scans stay within field boundaries even for many bare
attributes. Missing Set-Cookie values do not invoke a custom encoder.

24 local regressions and all **63,752 unchanged upstream tests** pass on Node
24 and Bun, including 68 snapshots. The 40-package HTTP archive gate now runs
936 tests per runtime and installer, actual callers, the full Express acceptance
suite and strict TypeScript consumers. These packages remain unreleased.

[API and intentional differences](packages/vcookie/README.md),
[verification](scripts/cookie-conformance/verification.json), and
[current isolated-process measurements](packages/vcookie/bench/README.md).
Parsing and several modern serializers remain slower; the measurements do not
establish an application speedup. Older mixed-process results describe the
replaced runtime only.

## vcontent-disposition

Independent implementation of all five **3.1.0** APIs, retaining verified
Express 5.3.0 attachment/download callers. Parsed parameter maps have direct
null prototypes, first empty values survive, and decoded extended parameters
normalize to their base name. Formatting preserves VPM's duplicate rejection
and explicit-extended-value precedence; values and options are captured once.

25 local regression tests and all 244 upstream cases pass on Node 24 and Bun.
The five documented expectation changes cover one redacted validation error,
two explicit-extended-value cases and two duplicate rejections. No parser cases
are adapted or skipped. Full Express acceptance, actual HTTP callers, strict
TypeScript consumers and npm/Bun archive installs verify caller integration.

[API and supported differences](packages/vcontent-disposition/README.md),
[conformance evidence](scripts/content-disposition-conformance/verification.json),
and [isolated-process measurements](packages/vcontent-disposition/bench/README.md).
Earlier mixed-process benchmark files describe the replaced runtime, not this
implementation. Finished runtime; a combined HTTP consumer release and app
adoption remain separate work.

## vbody-parser

The independent 2.4.0 middleware shares configuration, decompression and
error handling across JSON, forms, text and raw requests. Inflated byte limits
apply before verification and text decoding. The Functions Framework's
verification hook receives the original bytes. Abort and close paths detach
the decoder without destroying the request socket.

Across 1,666 factory settings, 1,600 match upstream. VPM rejects 65 unusable
configurations early and accepts an uppercase form charset. Four upstream
request assertions differ only in the strict JSON scalar diagnostic. Express
now runs its original verifier, parameter limit and whitespace assertions.

[Compatibility](packages/vbody-parser/README.md) · [Tests](packages/vbody-parser/test/verification.json) · [HTTP measurements](packages/vbody-parser/bench/README.md)

## vundici-types and vnode-types

**Declaration correctness:** `vundici-types` adds the missing `RequestInit.cache`
and Request/Response `.bytes()` declarations, permits the runtime's default
status for `Response.redirect(url)`, and requires a Blob when FormData append/set
receives a third argument. Two-argument coercible values remain supported. The
gate reproduces these gaps in undici-types 6.21.0 and verifies the corrected
signatures against Undici 6.21.3 and native Node/Bun behavior. These findings do
not imply the latest Undici major has the same gaps.

**Complete API coverage and focused loading:** all 38 upstream Undici declaration
files and 68 modern Node declaration files are retained, with source hashes and
licenses. Three legacy compiler compatibility files are omitted and recorded in
the provenance data; the modern Node API remains complete.
The new `vundici-types/web` entry point supplies Fetch, FormData, WebSocket, and
EventSource declarations to `vnode-types`. Required dispatcher/client types remain
reachable; unrelated agent/pool/mock exports are not loaded by ordinary Node
consumers. The full Undici API remains available from the root entry point.

**Compatibility:** `vnode-types` targets Node 22, based on @types/node 22.20.5;
it is not a declaration set for every Node major. The workspace's update from
22.14.1 also includes upstream maintenance improvements, not VPM inventions.
Both packages require TypeScript 7.0.2 or later. Select `vnode-types` explicitly
in `compilerOptions.types`. A small compatibility type root handles third-party
`reference types="node"` directives without installing duplicate Node declarations.
The package README documents this configuration and its limits. FormData's
stricter filename overload may reject previously accepted code that throws at
runtime. DOM projects continue to use TypeScript's standard browser globals.

**Dependency accounting:** `vnode-types` depends on `vundici-types`; the latter
requires `vnode-types` as a peer for Node APIs. This is an explicit declaration
dependency cycle, with no JavaScript runtime code. The workspace no longer uses
upstream Node/Undici declarations for its own type checks. Upstream packages
remain as test-only development dependencies in a separately locked
[comparison fixture](scripts/type-consumers/README.md), outside the workspace
and package archives. They reproduce the original gaps and check corrected
declarations against an actual Undici runtime. Replacing that baseline with VPM
would compare VPM against itself. Runtime declarations are separately checked
without any Node, Undici, or DOM ambient types.

**Evidence:** strict type gates run on the workspace's TypeScript 7.1 CLI (7.1.0-beta),
including CJS/ESM consumers and projects with and without DOM declarations.
Isolated archive installations check the real published-file selection and
rewritten workspace dependency versions. A reproducibility check compares every
declaration against pinned source archives plus explicit patches. No
`skipLibCheck` workaround is used. Legacy compiler dependencies, fixtures, and
version-routing metadata have been removed. Upstream declaration/runtime
comparisons use the same current compiler as VPM.

**Measurements:** with the same 18 runtime-package type consumers, upstream
Node 22.20.5, TypeScript 7.0.2, and ES2022-only strict configuration, the loaded
Undici graph shrank from **37 to 13 files**. All loaded files fell from **198 to
174**. Five alternating fresh-process samples on Node 24.22.1/macOS arm64 had
median compiler-reported memory of **69,277 → 67,686 KiB** (about 2% lower),
check time of **0.049 → 0.048 seconds**, and total compiler time of **0.067 →
0.065 seconds**, excluding process startup. Those millisecond differences do not
establish a compilation speedup or any application runtime improvement. See the
[method, raw measurements, and adoption guide](packages/vnode-types/README.md).

## Interpreting the evidence

Benchmark tables identify the runtime, date, inputs, and sampling method. Most
measure individual utility calls; `vsend`, `vserve-static` and `vbody-parser` measure sequential localhost HTTP
requests. Neither establishes production throughput, tail latency, or application
memory use. Known regressions belong beside gains. A correctness fix or easier
auditing does not by itself establish that an exploitable vulnerability was fixed.

Packages are currently available from this repository as standard package
archives. Registry publication, automatic replacement of installed dependencies,
and native VPM support in `bun install` remain future work. Applications benefit
only after adopting and validating the replacements they use.

## vget-nonce

Independent get-nonce 1.0.1 behavior for the style injection beneath scroll locking.
CommonJS and ESM share state, and the declarations permit clearing it with
undefined. No runtime dependencies, nonce generation or per-request storage.
Original/VPM precedence and the actual react-style-singleton 2.2.3 caller pass on
Node 24 and Bun, alongside clean package, browser and TS7 checks. Nanosecond-scale
[measurements](packages/vget-nonce/bench/results/README.md) are inconclusive.
Built but unreleased and unadopted. [Contract](packages/vget-nonce/README.md).

## vreact-style-singleton

Three independent React 19 stylesheet factories matching react-style-singleton
2.2.3, with vget-nonce as the only runtime dependency. Fixes nonempty dynamic CSS
updates, negative reference counts and direct server calls. Shared first-user
CSS ownership, CSP nonces and StrictMode cleanup remain intact. Original/VPM
checks include the unchanged react-remove-scroll consumer; clean npm/Bun archives
verify browser, SSR and TS7 consumers. Built, not released or adopted.
[Contract](packages/vreact-style-singleton/README.md),
[checks](scripts/style-singleton-conformance/README.md),
[measurements](packages/vreact-style-singleton/bench/results/README.md).

## vreact-remove-scroll-bar

Independent react-remove-scroll-bar 2.3.8 root and constants APIs for React 19.
Uses vreact-style-singleton and removes tslib. Gap calculation and all eight CSS
option combinations match upstream. CSS generation is memoized; cleanup targets
the body originally locked, negative counts normalize to zero, and server-side
measurements cannot be corrupted by a previous caller. Real scroll-lock consumers,
nested locks, StrictMode, hydration and clean npm/Bun archive consumers pass.
Built, not released or adopted. [Contract](packages/vreact-remove-scroll-bar/README.md),
[checks](scripts/scrollbar-conformance/README.md),
[measurements](packages/vreact-remove-scroll-bar/bench/results/README.md).

## vreact-remove-scroll

Independently implements the root, UI and sidecar contracts from react-remove-scroll
2.7.2 for React 19. A shared document controller replaces per-lock listener sets
and timer-expired event queues. Captured native event identity avoids stale wheel
decisions; touch movement uses successive positions, and forwarded child refs and
capture handlers are preserved. Eighteen original/VPM scenarios and packed
Node/Bun/browser/TS7 consumers verify the public behavior and intended repairs.
Built, not released or adopted. [Contract](packages/vreact-remove-scroll/README.md),
[fixture](scripts/scroll-conformance/README.md),
[measurements](packages/vreact-remove-scroll/bench/results/README.md).


## varia-hidden

Independently implements aria-hidden 1.2.6's four public helpers with no runtime
dependencies. Iterative path traversal preserves target subtrees, live regions
and script exemptions. Attribute ownership is separate for ARIA, inert and
markers; undo is idempotent, preserves original values and leaves different
external writes intact. Invalid targets cannot hide the whole document.
Original/VPM scenarios, actual Radix menu calls, clean npm/Bun archives, TS7 and
Chrome native inert/focus checks cover the behavior. Built, not released or
adopted. [Contract](packages/varia-hidden/README.md),
[fixture](scripts/aria-conformance/README.md),
[measurements](packages/varia-hidden/bench/results/README.md).

## vradix-primitive

Independent 1.2.0 event composition and DOM helpers with zero dependencies.
A secondary Document retains its own window/document; iframe focus traversal is
iterative. Current and app-version comparisons, an unchanged Radix Toggle caller,
clean archives, browser bundling and TypeScript 7 pass on Node 24/Bun.
See the [contract](packages/vradix-primitive/README.md) and
[untrimmed measurements](packages/vradix-primitive/bench/results/README.md).

## vradix-react-compose-refs

Independently implements `composeRefs` and `useComposedRefs` for React 19,
matching **@radix-ui/react-compose-refs 1.1.5** with app-version 1.1.2 controls.
There are no runtime dependencies beyond the React peer. Plain attachment avoids
allocating a cleanup-result array, and stable hook inputs reuse the composed
callback without creating an unused replacement each render.

Cleanup is idempotent and reentrant-safe. All refs are released in order even
when a cleanup throws, then the first thrown value is propagated unchanged;
upstream stops at the first error and can leave later refs attached. Normal
assignment, cleanup ordering, null handling and attachment exceptions retain
upstream behavior. Arbitrary callback side effects are not rolled back.

Each implementation passes 125 mixed-ref combinations, with paired controls for
intentional cleanup differences. Unchanged Slot 1.5.0 and 1.2.3 callers pass
StrictMode mount/update/unmount checks with original and VPM composition. Hook
identity, SSR, clean npm/Bun archives, module identity, TypeScript 7 declarations
and browser bundling also pass on Node 24 and Bun. The package is built but not
yet released or adopted.

See the [contract](packages/vradix-react-compose-refs/README.md),
[caller controls](scripts/compose-refs-conformance/README.md) and
[isolated measurements](packages/vradix-react-compose-refs/bench/results/README.md).
On Bun 1.4.4, plain attachment uses 67.5% less time and mixed attachment/cleanup
42% less, beyond control spread in every process pair. Node medians are lower
but direction is unestablished against the current controls; composition creation
is also inconclusive. No application-rendering improvement is claimed.
Explicit React namespace calls fix Bun browser linking, and an executed packed
primitive/Slot/ref bundle now checks the complete import path.


## vradix-react-slot

Independently implements Slot 1.5.0's public root, alias and named factories for
React 19, using `vradix-react-compose-refs`. Ordinary element slotting avoids child
traversal and child-list allocation; event composition scans parent props instead
of all child props. Child-first event returns, prop precedence, style/class
merging, ARIA ID deduplication, render functions and stable refs retain the
current contract. Multiple marked targets and cyclic lazy wrappers throw
explicitly; paired controls demonstrate the upstream failures.

The current and app-version controls, unchanged Radix Primitive 2.1.3 `asChild`
callers, StrictMode, hydration, clean npm/Bun archives, TypeScript 7 and browser
bundling are covered. Built, not released or adopted. See the
[contract](packages/vradix-react-slot/README.md),
[fixtures](scripts/slot-conformance/README.md) and
[isolated measurements](packages/vradix-react-slot/bench/results/README.md).
In React's development SSR build, ordinary buttons take 13.5% less time on Node 24
and 15% less on Bun beyond the control spread. Bun's 64-prop child improves 11.5%;
the other measured directions are inconclusive. These are renderer microbenchmarks,
not browser or whole-application speedups.


## vradix-react-primitive

Independently implements all 17 DOM components, the Root alias and discrete
custom-event dispatch from React Primitive 2.2.0. Native props and refs are
forwarded; `asChild` uses VPM Slot/ref composition. Named Slot wrappers are
created once per tag only when used, the component table is built in place, and
the forwarded prop record is reused. ReactDOM is loaded by this module only for
custom-event dispatch; application bundle savings are not claimed.

Current and app-version controls cover every tag. Unchanged Toggle 1.1.10
callers pass native/slotted state changes, controlled/disabled/prevented clicks,
StrictMode refs and hydration. A paired native-event control verifies that
custom-event updates flush synchronously. Clean npm/Bun archives, CJS/ESM,
TypeScript 7 DOM-only types and browser bundling are checked. Built, not released
or adopted. See the [contract](packages/vradix-react-primitive/README.md),
[fixtures](scripts/radix-react-primitive-conformance/README.md) and
[measurements](packages/vradix-react-primitive/bench/results/README.md).

Module initialization with warm dependencies uses 87% less time on Node 24 and
77.7% less on Bun 1.4.4, beyond control spread. Native/slotted-button SSR directions
are inconclusive. Lazy Slot creation defers work to first use. These measurements
do not establish cold-start, browser or whole-application speedups. Explicit
React namespace calls avoid incorrect destructured-import linking in Bun browser
bundles; the archive test executes a slotted SVG bundle to check the ref hook too.

## vradix-react-context

Independent context and scope factories target 1.3.0, with the app's 1.1.2
baseline retained as a control. Providers compare keys and values, fixing stale
context fields after equal-valued key changes. Composed scope records retain
identity across equivalent renders; context registration avoids repeatedly
copying the definition list. Default/null/optional reads, scope overrides,
unchanged ToggleGroup selection and hydration pass on Node 24 and Bun.
Clean archives, CJS/ESM, TypeScript 7 DOM-only types and browser bundles pass.
Built, not released or adopted. See the [contract](packages/vradix-react-context/README.md),
[fixtures](scripts/radix-context-conformance/README.md) and
[measurements](packages/vradix-react-context/bench/results/README.md).

Factory construction takes 95.5% less time on Node 24 and 76.5% less on Bun;
creating a 16-context scope takes 90.1% and 61.8% less, respectively, beyond
identical-code controls. Provider/consumer SSR directions are inconclusive on
both runtimes. These are construction/renderer microbenchmarks, not app speedups.
The archive gate now executes a scoped browser bundle, catching the Bun JSX
import-linking defect addressed by explicit namespace access.

## vradix-react-use-layout-effect

The layout-effect leaf retains Radix 1.1.4 scheduling and server behavior with a
direct React export. Browser ordering, cleanup, Strict Mode, the unchanged
callback-ref caller, and clean npm/Bun archives pass. SSR measurements establish
no speed difference. Built, unreleased and unadopted. See the
[contract](packages/vradix-react-use-layout-effect/README.md) and
[measurements](packages/vradix-react-use-layout-effect/bench/results/README.md).

## vfirebase-admin application-scope completion

Admin 14.5.0 now owns the remaining Auth endpoint validation and orchestration,
App Check token/replay verification, service routing and shared runtime helpers.
Unused providers and their exports are removed. The supported Auth API includes
`listUsers` for VentiMath's identity-audit tool. Its public declarations match the
supported surface, with attributed Firebase data shapes and diagnostics retained.

The same 1,801 selected upstream assertions run against upstream and VPM. The
47 VPM differences are the already-documented scheme, multipart and Storage
emulator corrections; Bun has six extra engine diagnostic differences in both
versions. Additional signed-token/replay controls, 292 schema comparisons and
existing local Auth/Firestore/Storage/FCM callers verify actual behavior.

Completion is scoped to the [documented APIs](packages/vfirebase-admin/README.md),
not all Firebase Admin products. VentiMath now uses upstream Admin 14 modular
imports; consuming VPM archives and validating the application cutover remain.
Google Auth and Firestore/Storage have completed their documented independent
application scopes as separate implementation units. See
[closeout measurements](packages/vfirebase-admin/bench/completion-results/README.md).

The final closeout recording shows Auth construction −61.8% Node / −48.9% Bun,
common disable-user validation −25.8% / −75.4%, and cached-key App Check signature
verification −42.1% / −23.2%. Richer profile validation still costs 538 → 814 ns
on Node and 426 → 562 ns on Bun; App Check construction costs 712 → 1,623 ns and
541 → 1,180 ns. All directions clear the retained identical-code controls;
these are CPU microbenchmarks, not application latency claims.

## vradix-react-use-callback-ref

Independent React 19 callback hook matching 1.1.5. Stable callable identity,
optional targets, transparent return/error forwarding and commit-phase updates
are checked against upstream, including suspended renders. The old layout-effect
fallback dependency is unnecessary on React 19. See the
[contract](packages/vradix-react-use-callback-ref/README.md) and
[measurements](packages/vradix-react-use-callback-ref/bench/results/README.md).

## vradix-react-use-effect-event

The React 19 implementation targets Radix effect-event 0.0.5. React 19.1 uses
one retained callback record, published only in the insertion phase; React 19.2
uses its native hook directly. The older-React layout-effect dependency and
separate memo hook are removed. Suspended or abandoned updates cannot replace
an already committed callback.

Controls run both upstream and VPM on actual React 19.1/19.2 in Node 24 and Bun,
including the unchanged controllable-state reducer and Dropdown Menu integration.
Clean archive consumers pass CJS/ESM, SSR, TypeScript 7 and browser-bundle checks.
[Isolated measurements](packages/vradix-react-use-effect-event/bench/results/README.md)
establish no speed difference for mounted updates or retained calls. The fallback
preserves upstream's more limited render-phase checks; native semantics remain
React's own. Built, unreleased and unadopted.

## vradix-react-id

The React 19 wrapper targets Radix ID 1.1.4 and delegates identity generation
to native React useId. It preserves the prefix and deterministic override while
removing extra state, layout effects, the legacy counter and a runtime dependency.
The hook is called even with an explicit ID, so override changes keep hook order.

Node 24 and Bun verify actual React 19.1/19.2 SSR, StrictMode, stable IDs, hydration
and Dropdown Menu 2.2.1 trigger/content accessibility links. Clean archive and
TypeScript 7 checks pass. [Isolated measurements](packages/vradix-react-id/bench/results/README.md)
establish no timing difference beyond the noisy identical-source controls. Built,
unreleased and unadopted.

## vpngjs application reader

The independently written synchronous reader targets pngjs 7.0.0 and the app's
figure validation/pixel inspection. It supports static PNG color/depth formats,
all filters and Adam7 using native zlib/CRC32, with no runtime dependencies.
An independent bounded RGBA8 fixture constructor/writer now covers the historical importer test. Streaming and unused transformation APIs remain omitted.

The parser checks bounds before bitmap allocation, bounds inflation to exact
scanline sizes, checks ignored ancillary chunk CRCs, and rejects duplicate
headers, missing image data and truncated zlib checksums. It also preserves the
PNG specification's permitted IDAT padding and masks unused transparency bits.
The default limits remain 16 million pixels / 10 MiB; importers with larger accepted bounds must pass explicit limits.

189 test groups pass on Node 24/Bun, including 162 exact valid corpus comparisons,
14 invalid-image rejections, 192 upstream-encoded fixtures, malformed-input
controls and real resvg output. The unchanged app's 28 image tests pass against
either decoder on Bun. Packed consumers and TypeScript 7 pass. The reader is consumed transitively by VLX/vresvg. The standalone reader/writer release adds 192 pixel comparisons, all 162 valid-corpus rewrite round trips and the unchanged historical-importer fixture. [Writer benchmarks](packages/vpngjs/bench/write/README.md) retain timing and encoded-size evidence; direct app adoption is separate.

[Final isolated measurements](packages/vpngjs/bench/results/README.md) establish
less time for small RGBA (−23.5% Node / −9.5% Bun), interlaced 16-bit RGB
(−26.0% / −42.4%) and 960×480 resvg output (−17.7% / −19.5%). Indexed transparency
is inconclusive on both runtimes. These are decode CPU timings, not measured
end-to-end application gains.

## vradix-react-use-controllable-state

The independent 1.3.0 implementation targets React 19. Controlled reducers now
notify after commit, avoiding duplicate StrictMode notifications and React 19.2
Effect Event render errors. Abandoned renders do not notify. Simple setters keep
identity and read the latest committed callback and prop; equality uses Object.is.
The obsolete layout-effect dependency is removed.

Node 24/Bun tests exercise both React 19.1 and 19.2, original-defect controls,
SSR, batching, suspended work and unchanged Dropdown Menu 2.2.1. Clean npm/Bun
archives, TypeScript 7 and browser bundles pass. Built, unreleased and unadopted.
[Isolated benchmarks](packages/vradix-react-use-controllable-state/bench/results/README.md)
establish no general state-commit gain. The corrected controlled reducer costs
3.2% more on Node with React 19.1; its unsafe upstream behavior prevents a React 19.2 timing
comparison. Direct controlled setter overhead is about 1 ns on Node with React 19.2 and
4 ns on Bun with React 19.1; the latter is a large percentage of a roughly 1 ns baseline.
These timings do not measure an application-level regression or improvement.

## vstripe application APIs

The independent 23.1.0 implementation covers the application's Checkout session
creation and signed snapshot webhook calls. It uses native Fetch/crypto, retains
request and idempotency snapshots across retries, bounds response buffering and
refuses credential-bearing redirects. Verification authenticates original bytes,
rejects malformed/duplicate timestamps and invalid UTF-8, and applies a symmetric
clock window. Other Stripe resources and thin notifications are outside scope.

Current upstream 23.1.0 already has zero runtime dependencies; dependency removal
is relative to the app's 17.7.0 baseline. Its default API version is current
2026-10-28.endive, so consuming the replacement requires reviewing the app's API
migration or explicitly retaining an older API version. Built, unreleased and
unadopted; no live payment calls were made during implementation.

Eleven Node 24/Bun test groups cover app-shaped wire contracts against both
upstream versions, API errors, retry advice and body/key preservation, signatures,
malformed inputs, redirect refusal and an interrupted response body. Clean npm/Bun
archives and CJS/ESM TypeScript 7 consumers pass. [Isolated measurements](packages/vstripe/bench/results/README.md)
compare current 23.1.0 using identical-source controls. Checkout request timings
use a synthetic Fetch transport; they do not measure Stripe network latency.

Final results establish roughly 99% lower client-construction cost on both
runtimes. Node byte-webhook verification is 5.3–11.1% lower; Bun's 32 KiB byte case
is 28.7% lower. String verification is inconclusive. The synthetic Checkout
pipeline is 70.5% lower on Node; Bun's median is 14.5% higher but remains
inconclusive against 24% identical-source control variation. No overall Bun
Checkout speedup is claimed.

Published VLX 0.3.0 independently rasterizes its own formula/problem drawings and
encodes PNGs, removing resvg and its native-platform dependency from the package.
The app still pins native-backed 0.2.3 until its separate repin. Node/Bun
pixel controls cover all shipped outlines and embedded figures; current app
layout tests pass. General SVG/CSS/font rendering is outside this scope.
[Optimized PNG measurements](packages/vlx/bench/raster-optimized/README.md):
all 1,800 decoded drawings stay identical to the initial owned renderer.
Node formula/page rendering uses about 80% less time; complete pictures remain
about 2× native resvg. Public archives pass clean installs with no native addon.

## Terminal color diagnostics

[vpicocolors](packages/vpicocolors) independently replaces Picocolors 1.1.1 with
zero dependencies. It preserves automatic color detection and inert browser
imports, restores outer formatting even for early closing escapes, and uses flat
replacement for long inputs. The unchanged PostCSS 8.5.8 caller passes source
frame/error/warning checks on Node and Bun. There are 4,018 formatter comparisons
and 1,728 environment combinations, plus fresh/frozen archive and type checks.
Node formatting retains 12–93% overhead; Bun nested/escape-rich cases retain
22–36% overhead. [Measurements](packages/vpicocolors/bench/results/README.md).
App adoption is not claimed.
