# Installing VPM packages

## Bun test declarations

Use [vbun-types 1.5.0 r2](../packages/vbun-types) with the
[Node 24 web profile](../packages/vundici-types/node24/). Download the
[consumer manifest](https://github.com/VentiMath/vpm/releases/download/vbun-types-1.5.0-r2/consumer-package.json)
and verify both archives against [SHA256SUMS](https://github.com/VentiMath/vpm/releases/download/vbun-types-1.5.0-r2/SHA256SUMS).

1. Merge the development dependencies and override in each project. Keep
   `@types/node` at 24.19.5. Node imports `undici-types` by name, so the
   override must keep that key and resolve to the `vundici-types` URL.
   Only apply this override where Node types are the sole importer. Projects
   using Undici clients, dispatchers or mocks should keep their full provider.
2. Remove direct `@types/bun` and `bun-types` dependencies.
   Use `"types": ["vbun-types", "node"]` in the compiler options, preserving
   unrelated types. Keep importing test helpers from `bun:test`.
3. If Bun keeps old Node declarations, temporarily override `@types/node` to
   24.19.5. Install, remove just the Node override, reinstall and repeat with
   `--frozen-lockfile`. Confirm one Node version and one web provider in the
   lockfile. Use `tsc --listFiles` to verify the actual compiler inputs.

The [published checks](../scripts/release-verification/2027-01-01-node24-bun-types.json)
cover three projects. The original [Bun-only release](../scripts/release-verification/2027-01-01-bun-types.json)
covers the site and Functions. Revision 2 adds the process, delay and
collection declarations used by SMTP. Neither package installs a runtime.

## Functions host and payments

Use the [two public pins](https://github.com/VentiMath/vpm/releases/download/vfunctions-framework-5.0.5/consumer-package.json)
with [Firebase Admin and Functions](#firebase-admin-and-functions).
Check the [archive hashes](https://github.com/VentiMath/vpm/releases/download/vfunctions-framework-5.0.5/SHA256SUMS)
before switching.

1. Keep the dependency key `@google-cloud/functions-framework` for
   [buildpack discovery](../packages/vfunctions-framework#google-buildpack-integration).
   Its URL installs `vfunctions-framework` 5.0.5. Remove the six overrides
   for `express`, `body-parser`, `on-finished`, `fast-deep-equal`, `minimist`
   and `read-package-up` when using the VPM host.
2. Replace `stripe` with `vstripe` 23.1.0. Update both dynamic imports.
   Pass `{ apiVersion: '2025-02-24.acacia' }` to both constructors to
   preserve the existing Checkout contract. Keep the raw webhook body
   and the [signature checks](../packages/vstripe#functions-cutover).
3. Refresh the Functions lockfile. Check the installed host and resolved
   package names, then repeat the frozen install and CLI discovery.
   See the [public install results](ADOPTION.md#functions-host-and-payments).

## Modular Firebase web app

Install [the single web pin](https://github.com/VentiMath/vpm/releases/download/vfirebase-app-0.16.8/consumer-package.json)
in place of `@firebase/app`. Switch the initializer and its test mock to
`vfirebase-app` together. Keep `vfirebase-auth` 1.13.13 and
`vfirebase-storage` 0.14.7. The App archive pins `vfirebase-component`,
`vfirebase-logger`, `vfirebase-util` and `vidb` internally.
No helper overrides are required. Verify [all five checksums](https://github.com/VentiMath/vpm/releases/download/vfirebase-app-0.16.8/SHA256SUMS)
and run the [installed registry checks](../scripts/firebase-client-conformance#modular-app-with-the-released-web-clients).

## Firebase Admin and Functions

The [coordinated release](https://github.com/VentiMath/vpm/releases/tag/vfirebase-functions-7.4.0)
includes 39 new archives. Use the [consumer manifest](https://github.com/VentiMath/vpm/releases/download/vfirebase-functions-7.4.0/consumer-package.json)
for the full switch. The Firestore-only instructions below apply to applications
that still use both original Firebase SDKs.

1. Replace both SDKs together. Add the three direct dependencies from the
   manifest. Use the same names for application imports, test mocks and
   command-line tools. The third dependency, `vgoogle-cloud-storage`, serves
   direct Storage imports. Keep optional dependencies enabled.
2. For the [VPM host](#functions-host-and-payments), omit the six overrides.
   Only consumers keeping Functions Framework 5.0.2 need those overrides.
   Express, body-parser and on-finished map the host to the VPM HTTP stack.
   The other keys retain its helpers and the validator's
   equality dependency. Remove the previous standalone Google SDK overrides
   when no other imports need them. The Firebase archives pin their own
   dependencies, including the Firestore and Storage group.
3. Import `Request` and `Response` from `vfirebase-functions/v2/https` for
   HTTP test doubles. Regenerate the lockfile and check a frozen install.
4. After compilation, [generate a fresh discovery manifest](../packages/vfirebase-functions/README.md#installed-application)
   before invoking Firebase CLI. Remove the generated file after use.

If site tests import server source, install `vfirebase-admin` and
`vfirebase-functions` together at the site root as well. The two SDK pins
are sufficient there when the site never imports Storage directly and does
not host Functions. Use public Admin subpaths even from maintenance tools.
Keep browser import checks for both upstream and VPM Firestore packages.
[Check the two roots independently](../scripts/firebase-functions-conformance#applications-with-two-installation-roots)
so a nested install cannot hide a missing site dependency.

See the [verified archive hashes](../scripts/release-verification/2027-01-01-firebase-functions.json)
and [application trial](ADOPTION.md#firebase-admin-and-functions-trial).
The supported services exclude Realtime Database. The original Functions SDK
loads that entry point, so switching Admin alone fails during startup.

## Firestore and Storage SDKs

Use the [six-package release](https://github.com/VentiMath/vpm/releases/tag/vgoogle-cloud-firestore-9.4.0)
with Firebase Admin 14.5.0 and Firebase Functions 7.4.0. Merge the five
[consumer overrides](https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/consumer-package.json)
into the Functions package. Leave optional dependencies enabled. Admin
imports the document and storage clients as optional dependencies.

The five keys are `@google-cloud/firestore`, `@google-cloud/storage`,
`google-auth-library`, `protobufjs` and `fast-deep-equal`. The document client
pins its API transport, GAX and tracing. Keep unrelated overrides including
`ansi-styles`, `minimist` and `read-package-up`.

This supersedes the staged SDK upgrades below. Once the six clients are in
place, remove the separate gRPC, Proto3 JSON, long, lodash.camelcase, Google
HTTP, metadata, logging, Storage and XML helper overrides from those upgrades.
Check other callers before removing a shared override. Regenerate the lock,
then verify a frozen install and local endpoint discovery. The release covers
Firestore documents, without administration, long-running operations or
telemetry exporters. See the [verified archive hashes](../scripts/release-verification/2027-01-01-firestore-sdk.json).

## Firestore gRPC client

Use the five Functions overrides in the [vgrpc-js 1.14.7 manifest](https://github.com/VentiMath/vpm/releases/download/vgrpc-js-1.14.7/consumer-package.json).
This supersedes the protobuf-only instructions below. Keep the protobufjs
and google-logging-utils entries. Remove standalone long and lodash.camelcase
overrides with the loader change. The loader pins both internally. Keep the
other SDK overrides. This client build excludes gRPC server and diagnostic APIs
and the loader CLI. See [verification](../scripts/release-verification/2027-01-01-grpc-client.json).

## Firestore transport

Merge the four overrides from the [vprotobufjs 8.8.1 manifest](https://github.com/VentiMath/vpm/releases/download/vprotobufjs-8.8.1/consumer-package.json)
into Functions alongside the earlier SDK groups. They cover protobufjs,
long, lodash.camelcase and the Google HTTP logging helper. Keep the SDK's
loader and Proto3 JSON serializer. Refresh the lockfile, check a frozen
install and exercise the [Firestore comparison](../scripts/google-wire-conformance).

See the [release verification](../scripts/release-verification/2027-01-01-google-wire.json)
for the three new archives and the [Google HTTP release](https://github.com/VentiMath/vpm/releases/tag/vgaxios-8.3.2)
for the shared logging override.

## Storage and Firestore helpers

Merge all six overrides from the [vduplexify 4.1.3 manifest](https://github.com/VentiMath/vpm/releases/download/vduplexify-4.1.3/consumer-package.json)
into the Functions manifest. Keep the SDK imports unchanged. For the XML
reader follow [Storage XML](#storage-xml) below. Regenerate the lockfile
and verify a frozen install. MIME 4 infers `text/javascript` for JavaScript
files where MIME 3 used `application/javascript`. Explicit content types
take precedence.

See [installed caller checks](../scripts/storage-helpers-conformance) and
[verified archive hashes](../scripts/release-verification/2027-01-01-storage-helpers.json).

## Storage XML

The [vfast-xml-parser 5.12.2 release](https://github.com/VentiMath/vpm/releases/tag/vfast-xml-parser-5.12.2)
ships eight packages. Merge the single `fast-xml-parser` override from its
[consumer manifest](https://github.com/VentiMath/vpm/releases/download/vfast-xml-parser-5.12.2/consumer-package.json)
into the Functions manifest. Storage keeps its original imports. Both entry
points resolve the same builder and number converter. Remove the earlier
`strnum` override if no other package imports it. Keep the other four
[Functions helper overrides](#storage-and-functions-helpers).

Regenerate the Functions lockfile, repeat a frozen install and run the
[Storage caller checks](../scripts/xml-parser-conformance). The
[verification record](../scripts/release-verification/2027-01-01-storage-xml.json)
lists archive hashes and the combined trial.

## Storage and Functions helpers

The [vread-package-up 11.0.0 release](https://github.com/VentiMath/vpm/releases/tag/vread-package-up-11.0.0)
ships seven packages. Merge the five overrides from its
[consumer manifest](https://github.com/VentiMath/vpm/releases/download/vread-package-up-11.0.0/consumer-package.json)
into the Functions manifest and refresh its lockfile. The URLs for
`vyocto-queue` and `vanynum` are already pinned by their callers.

Functions Framework uses `vminimist` and `vread-package-up`. The latter requires
`normalize: false` and returns raw metadata. Check for callers that expect
normalization before applying this override elsewhere. Storage uses
`vp-limit` and `vhtml-entities`. With the upstream XML reader, only the ESM entry
uses the `strnum` override. See [Storage XML](#storage-xml) when adopting the full reader.

See the [consumer tests](../scripts/functions-helpers-conformance) and
[verification record](../scripts/release-verification/2027-01-01-functions-helpers.json).

## Google HTTP

The [vgaxios 8.3.2 release](https://github.com/VentiMath/vpm/releases/tag/vgaxios-8.3.2)
includes 18 packages for Google Cloud Storage and Auth on Node 24+ and Bun.
Merge the six overrides in the [consumer manifest](https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/consumer-package.json)
into the Functions manifest. Preserve existing overrides and refresh the
Functions lockfile. No new top-level dependencies or import changes are needed.

Keep `node-fetch` 3 for Google GAX. The release uses native fetch for ordinary
vgaxios calls and the separate [vnode-fetch](../packages/vnode-fetch) 2.7.0
transport for Node agents, proxies, mTLS and streaming Storage callers. Its
internal helpers resolve from pinned URLs. Adding global overrides for
`node-fetch`, `agent-base` or `retry` would affect callers outside this group.
See the [verified graph and results](../scripts/release-verification/2027-01-01-google-http.json)
and the [Functions trial](ADOPTION.md#google-http-trial).

## JWT stack

The [JWT release](https://github.com/VentiMath/vpm/releases/tag/vjsonwebtoken-9.0.3)
provides vjsonwebtoken 9.0.3, vjws 4.0.1, vjwa 2.0.1 and vms 2.1.3 for Node 24+
and Bun 1.5.0. Merge the two overrides from
[consumer-package.json](https://github.com/VentiMath/vpm/releases/download/vjsonwebtoken-9.0.3/consumer-package.json)
into each independently installed application that uses these callers. Preserve
the other overrides and direct dependencies. Regenerate that application's lock
and verify a frozen install.

Firebase Admin imports `jsonwebtoken`. Google Auth Library and standalone
gtoken import `jws` directly. The archives pin their internal VPM dependencies,
so leave other consumers of `ms` and `jwa` alone. Keep `@types/jsonwebtoken`
where upstream jwks-rsa still needs it. Review the
[verification differences](../packages/vjsonwebtoken) before applying these
overrides to additional callers. See the [consumer trial](ADOPTION.md#jwt-stack-trial)
and [published checksums](../scripts/release-verification/2027-01-01-jwt.json).

## Vite 8 build group

The [release](https://github.com/VentiMath/vpm/releases/tag/vpostcss-8.5.35)
targets Vite 8.4.6, Rolldown 1.6.0 and Lightning CSS 1.33.0.
Convert the editor stylesheets to CSS and retire Sass and its watcher first.
Keep upstream picomatch for other consumers of `makeRe`, including custom
string-valued `assetsInclude` rules.

Merge the five [overrides](https://github.com/VentiMath/vpm/releases/download/vpostcss-8.5.35/consumer-package.json)
into the site manifest. The keys match third-party imports. The URLs install
vpostcss, vpicomatch, vtinyglobby, vrolldown-pluginutils and vdetect-libc.
Internal dependencies are pinned in the archives. Keep the existing Tailwind
pins. Drop the site's obsolete PostCSS peer and picocolors override, keeping
the Functions pin. Regenerate the site lock and confirm a frozen install.

[Caller checks](../scripts/vite-files-conformance#vite-8-build-release) ·
[Verification record](../scripts/release-verification/2027-01-01-vite.json)

## Tailwind build and typography

Merge these entries into the site's development dependencies. The [release](https://github.com/VentiMath/vpm/releases/tag/vtailwindcss-vite-4.3.5)
pins `vtailwindcss-node` and its mapping helpers through `vtailwindcss-vite`.
Keep the four engine versions below. No new overrides are required.

```json
{
  "devDependencies": {
    "vtailwindcss-vite": "https://github.com/VentiMath/vpm/releases/download/vtailwindcss-vite-4.3.5/vtailwindcss-vite-4.3.5.tgz",
    "vtailwindcss-typography": "https://github.com/VentiMath/vpm/releases/download/vtailwindcss-vite-4.3.5/vtailwindcss-typography-0.5.20.tgz",
    "tailwindcss": "4.3.5",
    "lightningcss": "1.33.0",
    "@tailwindcss/oxide": "4.3.5",
    "vite": "8.4.6"
  }
}
```

1. Change the default import from `@tailwindcss/vite` to `vtailwindcss-vite`.
   Keep the plugin call and the site's local plugins.
2. Change the typography directive to `@plugin "vtailwindcss-typography";`.
   Remove the old Vite and typography packages.
3. In VentiMath, remove the `@tailwindcss/aspect-ratio` directive and package.
   The legacy plugin disables native `aspect-video`, which sizes the scratch pad.
   Check for legacy `aspect-w-*` and `aspect-h-*` utilities before doing this elsewhere.

See the [public archive checks](../scripts/release-verification/2026-12-31-tailwind.json)
and [site comparison](ADOPTION.md#tailwind-build-trial).

## Mock accounts and contest version IDs

Use these direct dependencies without overrides. Each can be installed separately.

```json
{
  "dependencies": {
    "vjwt-decode": "https://github.com/VentiMath/vpm/releases/download/vjwt-decode-4.0.0/vjwt-decode-4.0.0.tgz",
    "vuuid": "https://github.com/VentiMath/vpm/releases/download/vuuid-9.0.1/vuuid-9.0.1.tgz",
    "vcrypto-js": "https://github.com/VentiMath/vpm/releases/download/vcrypto-js-4.2.0/vcrypto-js-4.2.0.tgz"
  }
}
```

- [vjwt-decode](../packages/vjwt-decode) accepts both the default import used
  by the mock sign-in handler and the named `jwtDecode` import. Decoding a
  token does not verify its signature.
- For new browser records, use `import { v4 as uuidv4 } from 'vuuid/v4'`.
  [vuuid](../packages/vuuid) uses Web Crypto here. Keep other UUID callers
  on their existing versions.
- [vcrypto-js](../packages/vcrypto-js) supplies the `sha256`, `hmac-sha256`,
  `enc-utf8` and `enc-base64` subpaths used for contest version IDs and the
  mock API. Use `import type { WordArray } from 'vcrypto-js'` in place of
  `CryptoJS.lib.WordArray`. These consumers can drop `@types/crypto-js`.

See the [verified archive hashes](../scripts/release-verification/2026-12-31-mock-and-contest-helpers.json)
and the [combined app check](ADOPTION.md#december-31-mock-and-contest-helpers).

## Keyboard shortcuts, mobile detection and development mocks

Merge the entries you need into your dependencies. Each of these packages
can be installed independently.

```json
{
  "dependencies": {
    "vkeycode": "https://github.com/VentiMath/vpm/releases/download/vkeycode-2.2.1/vkeycode-2.2.1.tgz",
    "vmobile-detect": "https://github.com/VentiMath/vpm/releases/download/vmobile-detect-1.4.5/vmobile-detect-1.4.5.tgz",
    "vmsw": "https://github.com/VentiMath/vpm/releases/download/vmsw-2.7.5/vmsw-2.7.5.tgz"
  }
}
```

- Use the default import from [vkeycode](https://github.com/VentiMath/vpm/releases/tag/vkeycode-2.2.1)
  for Messenger keyboard events.
- Use the default import from [vmobile-detect](https://github.com/VentiMath/vpm/releases/tag/vmobile-detect-1.4.5)
  for the scrollbar hint. Keep the touch and native-shell checks.
- Switch HTTP handlers to `vmsw` and worker setup to `vmsw/browser` together.
  [vmsw](https://github.com/VentiMath/vpm/releases/tag/vmsw-2.7.5) pins
  `vmswjs-interceptors` and `vstatuses` to the same release. No overrides
  are needed. Put the dynamic adapter import behind `import.meta.env.DEV`.
  Keep the MSW 2.7.5 worker or serve `vmsw/mockServiceWorker.js` at the
  existing URL. Scope is limited to same-origin development HTTP mocks
  under `/api/mock/`. See the [worker setup](../packages/vmsw/README.md).

The [verification record](../scripts/release-verification/2026-12-31-keyboard-mobile-mocks.json)
lists the SHA-256 digests and the three synthetic mobile exceptions.

## Charts, HTTP and swipe gestures

Each dependency can be adopted separately. Merge the entries you need into
your manifest and regenerate the lockfile.

```json
{
  "dependencies": {
    "vreact-apexcharts": "https://github.com/VentiMath/vpm/releases/download/vreact-apexcharts-2.2.1/vreact-apexcharts-2.2.1.tgz",
    "vky": "https://github.com/VentiMath/vpm/releases/download/vky-2.2.0/vky-2.2.0.tgz",
    "vreact-swipeable": "https://github.com/VentiMath/vpm/releases/download/vreact-swipeable-7.0.2/vreact-swipeable-7.0.2.tgz"
  }
}
```

- [vreact-apexcharts](https://github.com/VentiMath/vpm/releases/tag/vreact-apexcharts-2.2.1)
  provides a default import for Vite. Keep React 19.3.1 and ApexCharts 4.5.0
  for the VentiMath switch. The wrapper pins `vprop-types` and
  `vreact-fast-compare` itself. No helper overrides are needed.
- [vky](https://github.com/VentiMath/vpm/releases/tag/vky-2.2.0) exports two
  interfaces. Use `vky/legacy` for the existing clients, types, HTTP errors,
  mocks and dynamic imports. The root entry changes the prefix option,
  hook arguments and handling of response bodies on errors.
- [vreact-swipeable](https://github.com/VentiMath/vpm/releases/tag/vreact-swipeable-7.0.2)
  exports `useSwipeable` and the `SwipeableHandlers` type. Keep one hook per
  panel and change the module mock with the imports.

The [verification record](../scripts/release-verification/2026-12-31-charts-http-swipe.json)
includes hashes, the application revision and the scope of the browser checks.

## Highlighting and scheduling

[Install vprismjs](https://github.com/VentiMath/vpm/releases/tag/vprismjs-1.30.0)
for manual highlighting. [Use vscheduler](https://github.com/VentiMath/vpm/releases/tag/vscheduler-0.28.0)
for React DOM 19.3.1. The releases can be adopted independently.
Merge the relevant entries into the application's existing manifest.

```json
{
  "dependencies": {
    "vprismjs": "https://github.com/VentiMath/vpm/releases/download/vprismjs-1.30.0/vprismjs-1.30.0.tgz"
  },
  "overrides": {
    "scheduler": "https://github.com/VentiMath/vpm/releases/download/vscheduler-0.28.0/vscheduler-0.28.0.tgz"
  }
}
```

Import the [highlighter](../packages/vprismjs) as `import * as Prism from 'vprismjs'`.
Replace separate language registration imports with the built-in grammar
registry. Remove `prismjs` and `@types/prismjs` once all imports have moved.
A reader that switches themes can use the CSS strings from `vprismjs/themes`.
The palette and nested JSX highlighting can look different.

React DOM imports `scheduler` by name. The override points that request at the
[vscheduler](../packages/vscheduler) archive. Keep the existing React and React DOM
dependencies. No new direct dependency or Vite alias is needed. Rebuild the lock
and verify React DOM's resolved package name is `vscheduler`.
See the [installation checks](../scripts/release-verification/2026-12-31-prism-scheduler.json).

## Site helpers

Install either package directly. Both include their types and have no dependencies.

```json
{
  "dependencies": {
    "vlodash": "https://github.com/VentiMath/vpm/releases/download/vlodash-4.18.1/vlodash-4.18.1.tgz",
    "vqs": "https://github.com/VentiMath/vpm/releases/download/vqs-6.17.2/vqs-6.17.2.tgz"
  }
}
```

- [vlodash](../packages/vlodash) covers 24 helpers. Switch direct imports,
  including `vlodash/isEqual`, and update any explicit Vite optimizer entry.
  Keep standalone `lodash.*` utilities separate.
  [Manifest](https://github.com/VentiMath/vpm/releases/download/vlodash-4.18.1/consumer-package.json)
  · [Checksums](https://github.com/VentiMath/vpm/releases/download/vlodash-4.18.1/SHA256SUMS)
- [vqs](../packages/vqs) parses and serializes nested query strings.
  Change settings imports to `vqs`. Check for a string before decoding JSON
  from a field that could repeat.
  [Manifest](https://github.com/VentiMath/vpm/releases/download/vqs-6.17.2/consumer-package.json)
  · [Checksums](https://github.com/VentiMath/vpm/releases/download/vqs-6.17.2/SHA256SUMS)

Remove direct upstream and `@types` pins after migrating their callers.
Leave dependencies required by third parties alone. No overrides are needed.

## React Popper navigation

[vreact-popper 2.3.0](https://github.com/VentiMath/vpm/releases/tag/vreact-popper-2.3.0)
uses a [single dependency pin](https://github.com/VentiMath/vpm/releases/download/vreact-popper-2.3.0/consumer-package.json).
Keep React 19.3 and the existing Material r4 Floating UI pins. The wrapper
pins `vreact-fast-compare` 3.2.2 directly. No overrides are needed.
Verify the [checksums](https://github.com/VentiMath/vpm/releases/download/vreact-popper-2.3.0/SHA256SUMS).

```ts
import { Manager, Popper, Reference, type Placement } from 'vreact-popper';
```

Use `Placement` for the group menu. When those two menus are the only
callers, remove `react-popper` and `@popperjs/core`. The [navigation contract](../packages/vreact-popper)
covers explicit placements and conditional portals. Callers using `usePopper`,
custom callbacks or automatic placement need separate evaluation.

## Tiptap extensions

[vtiptap-extensions 3.35.3](https://github.com/VentiMath/vpm/releases/tag/vtiptap-extensions-3.35.3)
contains 16 editor extensions. Merge the [dependency pins](https://github.com/VentiMath/vpm/releases/download/vtiptap-extensions-3.35.3/consumer-package.json)
under their VPM names and regenerate the lockfile. No overrides are needed.
Keep one shared copy of Tiptap Core, ProseMirror, StarterKit and the React
bindings at 3.35.3. Check the [SHA-256 sums](https://github.com/VentiMath/vpm/releases/download/vtiptap-extensions-3.35.3/SHA256SUMS).

The [registration example](../scripts/tiptap-marks-conformance/release-editor.mts)
shows every import. Disable StarterKit's Bold, Blockquote, Code, Code Block,
Italic, Strike, Link and Underline before adding their replacements. Disable
its trailing node if the application provides one. Keep the custom selection,
upload and trailing node extensions. Extend Link from `vtiptap-extension-link`
and import TaskItem and TaskList separately, enabling nested tasks.

The [verified scope](../scripts/release-verification/2026-12-29-vtiptap.json)
covers the HTML and JSON editor. Markdown document conversion and replacing
the editor host are outside this release.

## Tiptap StarterKit

[vtiptap-starter-kit 3.35.3 r2](https://github.com/VentiMath/vpm/releases/tag/vtiptap-starter-kit-3.35.3-r2)
uses VPM packages for all 16 direct extension dependencies. To upgrade
from the first kit, change only this [single pin](https://github.com/VentiMath/vpm/releases/download/vtiptap-starter-kit-3.35.3-r2/consumer-package.json).
Keep Core, PM and the React bindings at 3.35.3. Change the import in the
[registration example](../scripts/tiptap-marks-conformance/release-editor.mts).

```ts
import { StarterKit } from "vtiptap-starter-kit"
```

Keep the previous 16 pins, disabled entries and custom extensions. The kit
pins eight extensions from r2 and reuses eight of the previous URLs.
The base kit needs no separate Heading or Horizontal Rule registration.
Apply the [List correction](#tiptap-list-correction) for ordered HTML and clipboard content.
Regenerate the lockfile and check the [SHA-256 sums](https://github.com/VentiMath/vpm/releases/download/vtiptap-starter-kit-3.35.3-r2/SHA256SUMS).
See [verification](../scripts/release-verification/2026-12-30-vtiptap-starter-kit-r2.json)
for browser, lockfile and install results.

## Tiptap List correction

Keep StarterKit r2 and merge the **overrides** entry from the
[List manifest](https://github.com/VentiMath/vpm/releases/download/vtiptap-extension-list-3.35.3/consumer-package.json).
Preserve the existing PM override. No direct List import or extra registration
is needed. The [standalone archive](https://github.com/VentiMath/vpm/releases/tag/vtiptap-extension-list-3.35.3)
preserves item-level marker styles and consecutive letters across `z` to `aa`.

Bun 1.5.0 can retain the older List URL when the override is added to an
existing lock. Check the **resolved List record** under `packages` in
`bun.lock`. Its URL must contain `/vtiptap-extension-list-3.35.3/`. The kit's
own dependency metadata still names the original archive.

If the record is stale, work in a temporary copy of the manifest and lock
with any local vendor paths available. Remove the direct StarterKit pin, run
`bun install --lockfile-only --ignore-scripts`, restore the manifest with both
overrides, and repeat that command. Review the lockfile diff before using it.
Verify a clean frozen install against the [checksums](https://github.com/VentiMath/vpm/releases/download/vtiptap-extension-list-3.35.3/SHA256SUMS)
and [editor probes](../scripts/release-verification/2026-12-30-vtiptap-starter-list.json).

## Tiptap editor hosts

The [integrated editor release](https://github.com/VentiMath/vpm/releases/tag/vtiptap-react-3.35.3-r2)
contains the React host, Core, PM and their shared editing dependencies.
See the [verification record](../scripts/release-verification/2026-12-31-vtiptap-react-r2.json).

For Bun 1.5.0, merge the dependencies and overrides from [consumer-package.json](https://github.com/VentiMath/vpm/releases/download/vtiptap-react-3.35.3-r2/consumer-package.json). Remove the direct upstream Core dependency. Keep the existing VPM StarterKit r2, extension list correction, extension registrations and React host. The two original peer names resolve to the VPM archives. Use the identical PM URL for both names. No per-module aliases are needed.

For npm, bind the two peer names directly to the same URLs listed in the overrides. Verify downloads against [SHA256SUMS](https://github.com/VentiMath/vpm/releases/download/vtiptap-react-3.35.3-r2/SHA256SUMS).

The release checks cover saved document loads, nested tasks and lists, shortcuts, selections, undo and redo, React uploads and teardown. The integrated PM host omits the tables subpath. Retain a table-capable host for editors with table extensions. Real mobile keyboards, platform IMEs, collaborative editing and internal drag moves remain outside the verified scope.

## Astryx design tools

Use [vastryxdesign-cli 0.7.36](https://github.com/VentiMath/vpm/releases/tag/vastryxdesign-cli-0.7.36)
with Node 24 or Bun 1.5.0. Add the [direct pin](https://github.com/VentiMath/vpm/releases/download/vastryxdesign-cli-0.7.36/consumer-package.json)
to the development dependencies and regenerate the lockfile.

```json
{
  "devDependencies": {
    "vastryxdesign-cli": "https://github.com/VentiMath/vpm/releases/download/vastryxdesign-cli-0.7.36/vastryxdesign-cli-0.7.36.tgz"
  }
}
```

The CLI pins its own vcommander, vbabel-parser and vzod archives. No overrides
are needed. Try `bun run vastryxdesign-cli docs tokens`. Use the same executable
name in scripts. The [command guide](../packages/vastryxdesign-cli) lists the four
available upgrade rules and the installed Astryx packages for Neutral builds.
Check the preview before writing changes. Keep upstream available for other
migrations, project setup and dynamic themes.
[Public install checks](../scripts/release-verification/2026-12-29-vastryxdesign-cli.json)

## Test windows

[Install vjsdom 31.3.0 r2](https://github.com/VentiMath/vpm/releases/tag/vjsdom-31.3.0-r2)
for isolated React tests, HTML checks and print previews. The
[consumer manifest](https://github.com/VentiMath/vpm/releases/download/vjsdom-31.3.0-r2/consumer-package.json)
lists the single direct dependency. For test-only use, put it in `devDependencies`.

```json
{
  "devDependencies": {
    "vjsdom": "https://github.com/VentiMath/vpm/releases/download/vjsdom-31.3.0-r2/vjsdom-31.3.0.tgz"
  }
}
```

Regenerate the lockfile. The 18 internal dependencies are pinned by URL and
need no overrides. Import `JSDOM` and `VirtualConsole` from `vjsdom`. Set up
the window before loading React DOM. If your runner bundles the DOM, use
`vjsdom` for its installation check, entry resolution and module mock. Keep
the bundle where it can resolve its external packages.

Each window supplies its own `CSS.escape`. If your test preload exposes
browser globals individually, assign `globalThis.CSS = dom.window.CSS`
alongside `window` and `document` for every new test window. The constructor
leaves the host globals alone. The bundled vcssstyle 6.2.0 supports
`writing-mode`, including inherited values used by scrollable regions.

The [supported API](../packages/vjsdom) covers a subset of jsdom. Layout
and resource loading are outside scope. Only use `runScripts: "outside-only"`
with trusted inputs. The [release checks](../scripts/release-verification/2026-12-31-vjsdom-r2.json)
cover fresh and locked npm and Bun installations and both module entries.

## Vite and Babel

Install only the tools your build imports. On Node 24 or later, use
[vvitejs-plugin-react 6.4.0](https://github.com/VentiMath/vpm/releases/tag/vvitejs-plugin-react-6.4.0)
with Vite 8 and your application's React installation. Vite supplies the JSX
transform. For standalone source analysis, use the parser archive from
[vbabel-core 8.1.9 revision 2](https://github.com/VentiMath/vpm/releases/tag/vbabel-core-8.1.9-r2).

```json
{
  "devDependencies": {
    "vvitejs-plugin-react": "https://github.com/VentiMath/vpm/releases/download/vvitejs-plugin-react-6.4.0/vvitejs-plugin-react-6.4.0.tgz",
    "vbabel-parser": "https://github.com/VentiMath/vpm/releases/download/vbabel-core-8.1.9-r2/vbabel-parser-8.1.9.tgz"
  }
}
```

For programmatic transforms, use the [Core manifest](https://github.com/VentiMath/vpm/releases/download/vbabel-core-8.1.9-r2/consumer-package.json).
Leave existing Babel 7 dependencies in place for plugins that require them.
Check the [parser grammar](../packages/vbabel-parser) against your sources
and pass [Core options](../packages/vbabel-core) explicitly.
[Release checks](../scripts/release-verification/2026-12-29-build.json)
include standalone parser installs and browser edits with Vite.

## Terminal layout

[vwrap-ansi 11.0.0 and the terminal layout helpers](https://github.com/VentiMath/vpm/releases/tag/vwrap-ansi-11.0.0)
ship together. For CLI tooling, use the four entries from the
[consumer manifest](https://github.com/VentiMath/vpm/releases/download/vwrap-ansi-11.0.0/consumer-package.json)
under devDependencies.

```json
{
  "devDependencies": {
    "vwrap-ansi": "https://github.com/VentiMath/vpm/releases/download/vwrap-ansi-11.0.0/vwrap-ansi-11.0.0.tgz",
    "vslice-ansi": "https://github.com/VentiMath/vpm/releases/download/vwrap-ansi-11.0.0/vslice-ansi-10.0.1.tgz",
    "vstring-width": "https://github.com/VentiMath/vpm/releases/download/vwrap-ansi-11.0.0/vstring-width-9.0.0.tgz",
    "vstrip-ansi": "https://github.com/VentiMath/vpm/releases/download/vwrap-ansi-11.0.0/vstrip-ansi-7.2.0.tgz"
  }
}
```

Five supporting archives resolve from pinned URLs. The [release checks](../scripts/release-verification/2026-12-24-terminal.json)
cover fresh and locked npm and Bun installations. No overrides are needed
for these four imports.

```js
import wrap from 'vwrap-ansi';
import slice from 'vslice-ansi';
import width from 'vstring-width';
import strip from 'vstrip-ansi';

const label = slice('東京 sync', 0, 4);
console.log(width(label), strip(wrap(label, 4))); // 4 東京
```

Existing third-party tools still resolve their original import names.
For Ionic 2.3.5, direct the four formatter imports to their VPM equivalents
at that caller and verify resolution in a clean installation. Older wrappers
can leave tabs intact and break joined emoji. Check each CLI before redirecting
other versions. See the [caller checks](../scripts/terminal-layout-conformance).

## React component and hook tests

Install [vtesting-library-react 16.3.3](https://github.com/VentiMath/vpm/releases/tag/vtesting-library-react-16.3.3)
alongside matching React and React DOM 19.3 peers. For a test suite the
single entry from the [consumer manifest](https://github.com/VentiMath/vpm/releases/download/vtesting-library-react-16.3.3/consumer-package.json)
belongs in devDependencies.

```json
{
  "devDependencies": {
    "vtesting-library-react": "https://github.com/VentiMath/vpm/releases/download/vtesting-library-react-16.3.3/vtesting-library-react-16.3.3.tgz"
  }
}
```

The archive pins `vtesting-library-dom` 10.4.2. That package pins
`vdom-accessibility-api` 0.7.1 and `varia-query` 5.3.2 from the same
release. No overrides, aliases or extra VPM pins are needed for callers
that import the React adapter alone.

In Bun, create the jsdom globals before importing the adapter in the
preload. Use `vtesting-library-react` in component tests. The default
entry registers cleanup when the runner provides a global hook. For
explicit cleanup, use `vtesting-library-react/pure` consistently.

```ts
const { cleanup, prettyDOM } = await import("vtesting-library-react");
```

This release targets React 19.3 and real timers. See the [adapter scope](../packages/vtesting-library-react)
and [DOM query coverage](../packages/vtesting-library-dom) for limitations.
Jest DOM matchers have a [separate pin](#test-assertions-and-css-identifiers).

[Verification record](../scripts/release-verification/2026-12-23-react.json) ·
[Checksums](https://github.com/VentiMath/vpm/releases/download/vtesting-library-react-16.3.3/SHA256SUMS)

## Test assertions and CSS identifiers

[The DOM matcher release](https://github.com/VentiMath/vpm/releases/tag/vtesting-library-jest-dom-8.0.0)
includes eight [documented matchers](../packages/vtesting-library-jest-dom#supported-matchers).
Check the list before migrating a suite. For VentiMath's contest links the
only direct test dependency needed for these assertions is the matcher.

```json
{
  "devDependencies": {
    "vtesting-library-jest-dom": "https://github.com/VentiMath/vpm/releases/download/vtesting-library-jest-dom-8.0.0/vtesting-library-jest-dom-8.0.0.tgz"
  }
}
```

Replace the Jest DOM import in the test preload, keeping it after jsdom setup.
Remove the old TypeScript suppression. The new entry has a module declaration.

```ts
await import("vtesting-library-jest-dom");
```

The archive pins `vredent`, `vstrip-indent`, `vmin-indent` and `vindent-string`
through its dependency tree. No overrides are needed. A failed attribute check
shows the expected and received values on Bun.

[The separate CSS helper](https://github.com/VentiMath/vpm/releases/tag/vcss-escape-1.5.1)
is for callers that escape CSS identifiers. The VPM matcher reads form control
names directly, so installing the matcher alone covers the site's current use.

```json
{
  "devDependencies": {
    "vcss-escape": "https://github.com/VentiMath/vpm/releases/download/vcss-escape-1.5.1/vcss-escape-1.5.1.tgz"
  }
}
```

Use `vcss-escape/pure` for an imported function without global changes.
The root entry installs `CSS.escape` only when missing.
See the [verification record](../scripts/release-verification/2026-12-21-dom.json).

## Line icons and the Astryx neutral theme

[vlucide-react 1.94.0 r2](https://github.com/VentiMath/vpm/releases/tag/vlucide-react-1.94.0-r2)
uses the application's React 19.3 instance. Its 94 original drawings cover
100 import names, including aliases.

```json
{
  "dependencies": {
    "vlucide-react": "https://github.com/VentiMath/vpm/releases/download/vlucide-react-1.94.0-r2/vlucide-react-1.94.0.tgz"
  }
}
```

Use named imports from `vlucide-react`. For Astryx neutral 0.7.36, add
`lineIconAlias` to Vite's `resolve.alias` array. The absolute path also
works when the theme has its own nested copy.

```ts
import { fileURLToPath } from "node:url";

const lineIconAlias = {
  find: /^lucide-react$/,
  replacement: fileURLToPath(import.meta.resolve("vlucide-react")),
};
```

This changes module resolution in Vite. The lockfile can still contain
the theme's transitive dependency. Check other bare imports before applying
the mapping because this [package](../packages/vlucide-react) covers a subset
of the catalog. [Verification results](../scripts/release-verification/2026-12-30-icons-pickers-r2.json)
include the unchanged theme registry.

## Material icons

[vmui-icons-material 9.6.0 r2](https://github.com/VentiMath/vpm/releases/tag/vmui-icons-material-9.6.0-r2)
provides the [31 application icons](../packages/vmui-icons-material). Use the
existing React 19.3 and Material r4 installations. Keep one Material instance.

```json
{
  "dependencies": {
    "vmui-icons-material": "https://github.com/VentiMath/vpm/releases/download/vmui-icons-material-9.6.0-r2/vmui-icons-material-9.6.0.tgz",
    "vmui-material": "https://github.com/VentiMath/vpm/releases/download/vmui-material-9.5.0-r4/vmui-material-9.5.0.tgz"
  }
}
```

```tsx
import Apple from "vmui-icons-material/Apple";
import { Share } from "vmui-icons-material";
```

Change the package prefix on direct imports and keep each icon suffix.
The drawings are original. Inspect the controls on light and dark backgrounds
during adoption. See the [verification record](../scripts/release-verification/2026-12-30-icons-pickers-r2.json).

## Material Lab and date pickers

Install either [Lab](../packages/vmui-lab) or the [date pickers](../packages/vmui-x-date-pickers)
under its VPM name. Both share React 19.3 and Material r4 with the application.
The pickers also need the existing date-fns pin. For both packages together,
merge these entries with the application's dependencies.

```json
{
  "dependencies": {
    "vmui-lab": "https://github.com/VentiMath/vpm/releases/download/vmui-lab-9.0.0-beta.11/vmui-lab-9.0.0-beta.11.tgz",
    "vmui-material": "https://github.com/VentiMath/vpm/releases/download/vmui-material-9.5.0-r4/vmui-material-9.5.0.tgz",
    "vmui-x-date-pickers": "https://github.com/VentiMath/vpm/releases/download/vmui-x-date-pickers-9.20.0-r2/vmui-x-date-pickers-9.20.0.tgz",
    "vdate-fns": "https://github.com/VentiMath/vpm/releases/download/vdate-fns-4.4.0/vdate-fns-4.4.0.tgz"
  }
}
```

```tsx
import Masonry from 'vmui-lab/Masonry';
import { Timeline, TimelineItem } from 'vmui-lab';
import { AdapterDateFns, LocalizationProvider, DateTimePicker } from 'vmui-x-date-pickers';
```

Switch the picker provider, adapter, fields and test imports together. This
release supports local JavaScript dates with the en-US adapter, the event
start and end controls and the reminder bell. Revision 2 clears the form value
when a section is incomplete, retaining the draft until it is repaired.
Lab covers responsive Masonry and the Timeline components. Keep an existing
Material install shared across components to preserve theme context.
See the [Lab checks](../scripts/release-verification/2026-12-20-material.json)
and [picker r2 checks](../scripts/release-verification/2026-12-30-icons-pickers-r2.json).

## Modular Auth

Install the [verified release](../scripts/release-verification/2026-12-20.json)
under its VPM name. Keep the existing Firebase app instance and switch all
Auth imports and test mocks together.

```json
{
  "dependencies": {
    "vfirebase-auth": "https://github.com/VentiMath/vpm/releases/download/vfirebase-auth-1.13.13/vfirebase-auth-1.13.13.tgz"
  }
}
```

```ts
import { initializeAuth, indexedDBLocalPersistence } from 'vfirebase-auth';
import { renderGoogleButton, prepareAppleSignIn } from 'vfirebase-auth/browser';

const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
await auth.authStateReady();
```

The [browser setup](../packages/vfirebase-auth/README.md#direct-browser-tokens)
covers the provider scripts, authorized origins and Apple return URI. Only the
optional popup fallback needs the `vfirebase-auth/callback` route.
Verify real provider consent, account linking and device sessions on staging
before rollout.

## Modular Storage

Use the [verified archive](../scripts/release-verification/2026-12-20.json) for explicit-app uploads.

```json
{
  "dependencies": {
    "vfirebase-storage": "https://github.com/VentiMath/vpm/releases/download/vfirebase-storage-0.14.7/vfirebase-storage-0.14.7.tgz"
  }
}
```

```ts
import { getStorage, ref, uploadBytesResumable } from 'vfirebase-storage';
```

Keep the existing app and Auth initializer. Pass that app to `getStorage(app)`.
Only switch the upload import. Read, delete and list operations are outside
[the supported scope](../packages/vfirebase-storage).

## Desktop scrolling and nested update types

Add the packages directly to the site. Each archive is self-contained.
[Public archive verification](../scripts/release-verification/2026-12-19.json)

```json
{
  "dependencies": {
    "vperfect-scrollbar": "https://github.com/VentiMath/vpm/releases/download/vperfect-scrollbar-1.5.6/vperfect-scrollbar-1.5.6.tgz",
    "vtype-fest": "https://github.com/VentiMath/vpm/releases/download/vtype-fest-4.40.0/vtype-fest-4.40.0.tgz"
  }
}
```

```ts
import PerfectScrollbar from 'vperfect-scrollbar';
import 'vperfect-scrollbar/css/perfect-scrollbar.css';
import type { PartialDeep } from 'vtype-fest';
```

Keep the native fallback for mobile and touch devices. Change both imports
in FuseScrollbars together so that the [desktop controls](../packages/vperfect-scrollbar)
use their own stylesheet.

The [declaration package](../packages/vtype-fest) also supports the
`vtype-fest/source/partial-deep` path. Use type-only imports. A supplied
array replaces the entire list by default. Leave third-party dependencies
on type-fest alone because they may use other helpers.

## Notifications, translations, forms and date utilities

These releases retain VPM package names in direct dependencies and imports.
Merge the applicable pins, then migrate those application imports. React/React
DOM 19.3 remain peers; internal VPM runtime dependencies are pinned to immutable
assets in the same release. No VPM name falls back to an npm registry package.

| Package | Direct dependency URL |
| --- | --- |
| `vnotistack` | `https://github.com/VentiMath/vpm/releases/download/vnotistack-3.0.2/vnotistack-3.0.2.tgz` |
| `vi18next` | `https://github.com/VentiMath/vpm/releases/download/vreact-i18next-18.0.1-r2/vi18next-27.1.1.tgz` |
| `vreact-i18next` | `https://github.com/VentiMath/vpm/releases/download/vreact-i18next-18.0.1-r2/vreact-i18next-18.0.1.tgz` |
| `vreact-hook-form` | `https://github.com/VentiMath/vpm/releases/download/vreact-hook-form-7.92.0/vreact-hook-form-7.92.0.tgz` |
| `vhookform-resolvers` | `https://github.com/VentiMath/vpm/releases/download/vreact-hook-form-7.92.0/vhookform-resolvers-7.0.6.tgz` |
| `vzod` | `https://github.com/VentiMath/vpm/releases/download/vreact-hook-form-7.92.0/vzod-4.6.7.tgz` |
| `vdate-fns` | `https://github.com/VentiMath/vpm/releases/download/vdate-fns-4.4.0/vdate-fns-4.4.0.tgz` |

Use both translation pins together so initialization and hooks share one engine.
With r2, an explicitly undefined interpolation value renders as blank. Omitting
the key entirely preserves the placeholder.
Keep explicit English fallback, key separator and interpolation settings. Resource
bundles and hooks are supported; rich-text components and network plugins are not.
The form stack uses `vhookform-resolvers/zod` and adopts Zod 4 error/default
semantics; remaining parsing overhead and excluded APIs are documented in the
[form](../packages/vreact-hook-form/README.md) and [schema](../packages/vzod/README.md)
contracts. Notification custom transitions remain outside the
[vnotistack contract](../packages/vnotistack/README.md).

`vdate-fns` supports plain Date/en-US and the tested MUI adapter. MUI's unchanged
AdapterDateFns imports `date-fns`; map that name **and its subpaths** to
`vdate-fns` in the application's bundler and type resolution. Merely updating
application imports leaves the adapter using upstream. Keep the direct package
named `vdate-fns`; the indirect caller mapping is an explicit migration step.
See [date scope and timezone requirements](../packages/vdate-fns/README.md).

Each release includes `consumer-package.json`, `release-manifest.json` and
`SHA256SUMS`. Exact archives are checked before publication; public-URL npm/Bun
installs, frozen locks and hashes are checked afterwards. Browser controls use
installed runtime bytes. App adoption, full app tests and deployment are separate.

## PNG reader and fixture writer

Use [vpngjs 7.0.0](https://github.com/VentiMath/vpm/releases/tag/vpngjs-7.0.0) for
`PNG.sync.read`, `new PNG({width,height})` and `PNG.sync.write` with RGBA8 data:

```json
{
  "dependencies": {
    "vpngjs": "https://github.com/VentiMath/vpm/releases/download/vpngjs-7.0.0/vpngjs-7.0.0.tgz"
  }
}
```

Import `{PNG}` from `vpngjs` for both readers and the fixture writer. Remove the
separate npm fixture writer once these callers are migrated.
The release tag and consumer manifest use `vpngjs`; the manifest contains only
a direct dependency under that name, with no original-name alias or override.
The earlier `pngjs-7.0.0` tag is superseded; existing pinned URLs remain available.
The package includes its own declarations. It has no runtime dependencies; older
VLX/resvg sibling archives remain immutable reader-only builds. Read and write
bounds and excluded streaming/alternate encoding APIs are in the
[package contract](../packages/vpngjs/README.md). The historical importer must
explicitly retain its 32-million-pixel / 16-MiB read limits. Release checks cover
fresh/frozen npm/Bun installs under `vpngjs` and exact published bytes.


## Material React Table

[vmaterial-react-table 3.2.1 r5](https://github.com/VentiMath/vpm/releases/tag/vmaterial-react-table-3.2.1-r5)
contains the independent widget and its five VPM data helpers. Import and install
it as `vmaterial-react-table`:

```json
{
  "dependencies": {
    "vmaterial-react-table": "https://github.com/VentiMath/vpm/releases/download/vmaterial-react-table-3.2.1-r5/vmaterial-react-table-3.2.1.tgz"
  }
}
```

Use the 22 shared [Material packages](#material) from `vmui-material-9.5.0-r4`.
The widget pins its five helper packages automatically. The release's
`consumer-package.json` also lists the helpers for callers that import them directly.
Revision 5 treats saved searches as literal text, sorts grade ranges numerically
across blank rows and keeps the order of shift-clicked sort keys.
Runtime imports, public types and peers all use VPM names. React and React DOM
remain application peers; npm Material and Emotion are not required by this
widget. Original-name resolver mappings are only for unchanged third-party
callers, not installation aliases. Internal Table/ranking/highlight dependencies
are pinned to this release's public URLs without registry authentication.

This is the [flat DataTable contract](../packages/vmaterial-react-table/README.md),
including VentiMath’s custom toolbar, filters, sorting, grouping, selection/actions,
pagination and column visibility/order/pinning. Its independently designed markup
is not pixel-identical. Editing, nested data/headers, resizing, virtualization and
unlisted exports are outside scope. The package does not change application routes
or implement the resource/contest screens. Verify those screens’ styling and
business actions when adopting it; publication is not adoption.

The earlier [Table-only release](#tanstack-table) remains available for callers
keeping upstream MRT. Its `@tanstack/react-table` override is not needed by this
widget, which imports `vtanstack-react-table` directly. Only remove an existing
Table dependency or override after checking for other application callers.

The release includes `consumer-package.json`, `release-manifest.json` and
`SHA256SUMS`. Published checks install the consumer manifest with fresh npm/Bun
caches and frozen locks, compare all six packages to their archives, and run
React 19.3.1, Node/Bun SSR, CJS/ESM, strict TypeScript 7 and Chrome controls.

```sh
node scripts/pack-material-table-release.cjs --ref COMMIT_SHA --tag vmaterial-react-table-3.2.1-r5 --out /absolute/path/to/empty-output
node scripts/check-material-table-release.cjs /absolute/path/to/output
node scripts/check-material-table-release.cjs /absolute/path/to/output --published
```

Before publication npm redirects internal URLs to local archives; Bun checks
exact extracted bytes after a frozen peer install. The published check then uses
unchanged public dependency URLs with both managers, without overrides.

## TanStack Table

[Table 9.3.1](https://github.com/VentiMath/vpm/releases/tag/table-9.3.1) contains
`vtanstack-react-table` 9.3.1, `vtanstack-table-core` 9.3.1 and `vtanstack-store`
0.11.2. Keep existing Table imports and merge these pins:

```json
{
  "dependencies": {
    "@tanstack/react-table": "https://github.com/VentiMath/vpm/releases/download/table-9.3.1/vtanstack-react-table-9.3.1.tgz"
  },
  "overrides": {
    "@tanstack/react-table": "https://github.com/VentiMath/vpm/releases/download/table-9.3.1/vtanstack-react-table-9.3.1.tgz"
  }
}
```

The override routes Material React Table's transitive import to the same adapter.
The archive pins its two internal dependencies to sibling URLs; no registry
account or additional overrides are needed. React/ReactDOM remain app peers.
This supports current v9 hooks and the app's v8 `useReactTable` contract. Read
[the documented flat-table scope](../packages/vtanstack-react-table/README.md)
before changing other callers. Nested source rows/headers, interactive resizing
and arbitrary feature plugins are outside scope. Publication does not adopt
Table in the app or replace Material React Table itself.

The release contains exact source/archive hashes, `consumer-package.json`,
`release-manifest.json` and `SHA256SUMS`. Fresh/frozen npm and Bun installs verify
CJS/ESM, React19.3.1, TypeScript7 and Chrome caller/lifecycle checks. The 37
resource/contest scenarios cover the pending app columns, including partial
pagination, custom grouped sorting and select/multi-select filters. Performance
limitations remain in each package's benchmark report.

```sh
node scripts/pack-table-release.cjs --ref COMMIT_SHA --tag table-9.3.1 --out /absolute/path/to/empty-output
node scripts/check-table-release.cjs /absolute/path/to/output
node scripts/check-table-release.cjs /absolute/path/to/output --published
```

Before publication, npm redirects internal URLs to local archives; Bun checks
exact extracted bytes after a frozen peer install. Published checks install only
the public adapter URL with its upstream-name override and fresh caches.

## Stylis RTL middleware

The [Stylis RTL 2.1.1 release](https://github.com/VentiMath/vpm/releases/tag/stylis-plugin-rtl-2.1.1) contains `vstylis-plugin-rtl` and its pinned `vcssjanus` foundation. Keep the existing import and replace the direct dependency value:

```json
{
  "dependencies": {
    "stylis-plugin-rtl": "https://github.com/VentiMath/vpm/releases/download/stylis-plugin-rtl-2.1.1/vstylis-plugin-rtl-2.1.1.tgz"
  }
}
```

Internal dependency URLs are pinned in the archive; no additional override is needed. If the previous `cssjanus` override was added solely for this wrapper, it becomes unnecessary after this change. Verify the refreshed lockfile before removing an override shared by other callers. The middleware operates on the existing Stylis 4 tree, so it does not install a second Stylis engine.

The [package contract](../packages/vstylis-plugin-rtl/README.md) covers nested-layer and noflip corrections. Fresh/frozen npm and Bun consumers verify exact archive bytes, original-name imports, Node/Bun/TypeScript7 and Chrome computed styles. Apply the app pin and lockfile together, and check both theme directions; publication does not establish app adoption.

## CSS direction conversion

The [CSSJanus 2.3.1 release](https://github.com/VentiMath/vpm/releases/tag/cssjanus-2.3.1) provides the independent `vcssjanus` implementation. VentiMath uses it transitively through `stylis-plugin-rtl`; keep that wrapper and its imports, and merge this override:

```json
{
  "overrides": {
    "cssjanus": "https://github.com/VentiMath/vpm/releases/download/cssjanus-2.3.1/vcssjanus-2.3.1.tgz"
  }
}
```

The package has no dependencies. The release includes its exact consumer fragment, source/archive hashes and a manifest. Fresh and frozen npm/Bun installs verify that the unchanged wrapper resolves the VPM archive. The [contract](../packages/vcssjanus/README.md) documents intentional corrections and [benchmarks](../packages/vcssjanus/bench/results/README.md) retain the whole-stylesheet regression. Verify LTR and RTL in the app before treating this as adopted; publication alone is not adoption.

## Navigation Autosuggest

The [Autosuggest 10.1.0 release](https://github.com/VentiMath/vpm/releases/tag/autosuggest-10.1.0-r2)
contains `vreact-autosuggest` and the four helpers used by navigation search.
Revision r2 fixes first-result highlighting during incremental typing, including
immediate Enter selection and arrow-key restoration.
Keep the application's existing imports and replace these two dependency values:

```json
{
  "dependencies": {
    "react-autosuggest": "https://github.com/VentiMath/vpm/releases/download/autosuggest-10.1.0-r2/vreact-autosuggest-10.1.0.tgz",
    "autosuggest-highlight": "https://github.com/VentiMath/vpm/releases/download/autosuggest-10.1.0-r2/vautosuggest-highlight-3.3.4.tgz"
  }
}
```

These dependency keys install the VPM archives under the existing import names.
No import changes, Vite aliases, TypeScript paths, registry authentication or
dependency overrides are needed. The widget archive pins `vreact-themeable`,
`vsection-iterator` and `vshallow-equal` to sibling release URLs. Do not also add
a duplicate `vreact-autosuggest` dependency. Keep the app's React/ReactDOM peers;
the release checks cover React 19.1 and 19.2 on Node 24 and Bun.

| Package | API baseline |
| --- | --- |
| `vreact-autosuggest` | react-autosuggest 10.1.0 |
| `vautosuggest-highlight` | autosuggest-highlight 3.3.4 |
| `vreact-themeable` | react-themeable 1.1.0 |
| `vsection-iterator` | section-iterator 2.0.0 |
| `vshallow-equal` | shallow-equal 3.1.0, including the app's 1.2.1 array/object entry points |

The existing navigation caller was checked with its real MUI input and popup
using synthetic navigation. The [widget contract](../packages/vreact-autosuggest/README.md)
documents composition, grouped-list and ref corrections; the
[highlight contract](../packages/vautosuggest-highlight/README.md) documents
Unicode behavior. Publication does not adopt or deploy the packages. Commit the
app's dependency and lockfile changes together, then verify its search before
merging the separate consumer change.

`consumer-package.json`, `release-manifest.json` and `SHA256SUMS` record the root
pins, source commit, dependency URLs and archive/source hashes. Existing assets
are immutable; a correction uses a new revision tag.

```sh
node scripts/pack-autosuggest-release.cjs --ref COMMIT_SHA --tag autosuggest-10.1.0-r2 --out /absolute/path/to/empty-output
node scripts/check-autosuggest-release.cjs /absolute/path/to/output
# After publication:
node scripts/check-autosuggest-release.cjs /absolute/path/to/output --published
```

Before publication, npm redirects internal URLs to local archives and Bun tests
exact extracted archives after installing peers. After publication, both install
only the two public root URLs using fresh caches and no overrides. The checks
verify all five packages and frozen locks, unchanged upstream-name imports,
Node/Bun module identity and server rendering, TypeScript 7, and Chrome keyboard,
mouse, composition, focus and custom-popup behavior.

## Radix Dropdown Menu

The [Dropdown Menu 2.2.1 release](https://github.com/VentiMath/vpm/releases/tag/radix-dropdown-2.2.1)
contains `vradix-react-dropdown-menu` and its complete **35-package VPM closure**.
Each package retains its own upstream-aligned version; 2.2.1 identifies the
Dropdown Menu baseline, not the versions of all 35 foundations.

Merge these entries into the application's existing package.json:

```json
{
  "dependencies": {
    "@radix-ui/react-dropdown-menu": "https://github.com/VentiMath/vpm/releases/download/radix-dropdown-2.2.1/vradix-react-dropdown-menu-2.2.1.tgz"
  },
  "overrides": {
    "@radix-ui/react-dropdown-menu": "https://github.com/VentiMath/vpm/releases/download/radix-dropdown-2.2.1/vradix-react-dropdown-menu-2.2.1.tgz"
  }
}
```

Keep existing `@radix-ui/react-dropdown-menu` imports, including Amplify UI's.
The single upstream-name override routes transitive callers to the same package
instance as direct consumers. Do not add a duplicate `vradix-react-dropdown-menu`
dependency. React and ReactDOM 19 remain app peers. All internal VPM dependencies
are already pinned to immutable sibling release URLs: no 35-entry override
block, npm registry account or authentication is needed. Other upstream Radix
or Floating UI families are not globally replaced by this recipe.

The release includes `consumer-package.json`, `release-manifest.json` and
`SHA256SUMS`. The packer snapshots a committed dependency closure and changes
only dependency locations. Source/archive hashes identify the exact files.
Fresh npm/Bun consumers verify the public root URL, transitive caller identity,
frozen locks, Node/Bun CJS/ESM/SSR, TypeScript 7 and Chrome keyboard/pointer/focus
behavior. The package [contract](../packages/vradix-react-dropdown-menu/README.md)
records IME and iframe improvements and the limits of browser/accessibility
verification. Commit the app dependency and lockfile changes together and run
its consumer tests before merging; publication itself does not migrate the app.

```sh
node scripts/pack-radix-dropdown-release.cjs --ref COMMIT_SHA --tag radix-dropdown-2.2.1 --out /absolute/path/to/empty-output
node scripts/check-radix-dropdown-release.cjs /absolute/path/to/output
# After publication:
node scripts/check-radix-dropdown-release.cjs /absolute/path/to/output --published
```

Before publication, npm redirects internal URLs to the exact local archives;
Bun checks extracted archives after installing peers. After publication both
install the public URLs with fresh caches and only the single caller override.

## Scrumboard drag and drop

The [vhello-pangea-dnd 18.0.1 r2 release](https://github.com/VentiMath/vpm/releases/tag/vhello-pangea-dnd-18.0.1-r2)
provides `vhello-pangea-dnd` for the application's nested column/card lists.
Install it under the same VPM name used in your imports.

```json
{
  "dependencies": {
    "vhello-pangea-dnd": "https://github.com/VentiMath/vpm/releases/download/vhello-pangea-dnd-18.0.1-r2/vhello-pangea-dnd-18.0.1.tgz"
  }
}
```

React and ReactDOM 19 remain app peers. No overrides, registry authentication or
transitive runtime packages are needed. Commit package.json and bun.lock together
and verify the app before adopting; publication does not modify the app.

This release implements the app-used API, including mouse/touch/keyboard moves,
empty/cross-list drops and scrolling. It uses immediate movement previews and
has no drop animation. Virtual lists, combining and custom sensors are outside
its scope. See the [contract and browser evidence](../packages/vhello-pangea-dnd/README.md).

The release includes the archive, consumer-package.json, release-manifest.json
and SHA256SUMS. Source files are checked against the committed snapshot, and
public installs are verified from fresh npm and Bun caches.

```sh
node scripts/pack-dnd-release.cjs --ref COMMIT_SHA --tag vhello-pangea-dnd-18.0.1-r2 --out /absolute/path/to/empty-output
node scripts/check-dnd-release.cjs /absolute/path/to/output
node scripts/check-dnd-release.cjs /absolute/path/to/output --published
```

## VLX math rendering

**VentiLaTeX (VLX)**, pronounced **“Vee Ell Ex,”** is VentiMath's independent math
renderer. The [VLX release](https://github.com/VentiMath/vpm/releases/tag/vlx-0.3.10)
provides its `vlx` package for frontend math and backend pictures:

```sh
bun add vlx@https://github.com/VentiMath/vpm/releases/download/vlx-0.3.10/vlx-0.3.10.tgz
```

Import browser rendering from `vlx` and its optional DOM lifecycle from `vlx/dom`.
No KaTeX stylesheet, engine selection, registry account or dependency overrides
are needed. The archive pins `vpngjs` and the shared `vresvg` rasterizer to sibling release
URLs. They support the separate Node image entries and are excluded from browser
builds.
VLX 0.3.0 includes its own bounded PNG rasterizer. No native addon is required.
Import `renderProblemPng` from `vlx/problem` for Discord picture output.

Version **0.2.3** retains r7's native React SVG/MathML elements without HTML insertion.
It preserves formula nodes, focus and scroll across parent updates and keeps the
same loading boundary after lazy imports. It keeps formula-only input strict
and renders all **99,635** audited expressions after verified source repairs: 165 statements, two current rubrics,
and 94 bare answer/choice values. All 99,184 originally KaTeX-accepted expressions
still render. Wrapped answers are corrected at ingestion, not by the renderer.
`observeMath` skips style/layout work for fitting or hidden formulas; forced-colors
CSS is shared per document. `preloadMath()` enables immediate first-pass React
rendering; `MathProvider` supplies shared loading and localized scroll defaults.
See the [coverage record](../scripts/vlx-conformance/production-coverage.json).

For React 19, import `InlineMath`, `DisplayMath` and `MathText` from `vlx/react`.
React remains an optional peer supplied by the app. Core imports are synchronous;
React imports split the renderer into a dynamic chunk with a compatible bundler.
For static HTML without React or `observeMath`, import `vlx/styles.css` once, or
call `installMathStyles(document)` from `vlx/dom`, for forced-colors support.

**0.2.0** adds `renderDocument` and `MathDocument` for automatic equation
numbering, labels and forward/back references. Existing formula/text components
keep their behavior; use `MathDocument` for a complete reference scope. See the
[document API](../packages/vlx/README.md#automatic-equation-references-020).
Version **0.2.1** also corrects indexed-root degrees in web and picture output,
standalone paragraph fractions, bold choice labels and break-only paragraph spacing.
**0.2.2** adds the needed Unicode glyphs and fullwidth/soft-hyphen handling.
The saved full-problem corpus renders all 20,835 records after four separately
verified source repairs; this is renderability with placeholder figures, not
complete visual acceptance. **0.2.3** typesets bounded `itemize`/`enumerate`
lists in problem pictures and preserves apostrophes/closing quotes across inline
math boundaries. These are presentation fixes; source records are unchanged.

**0.3.10** handles Dirac notation, annotated arrows, additional mathematical
symbols, aligned prose and bounded circuit and two-cell diagrams. A formula
that cites an external theorem via `\Cref` needs the corresponding display
text in `referenceText`. See the [notation examples](../packages/vlx/README.md).

**0.3.9** adds `\mathfrak`, grouped restrictions, `\twoheadrightarrow` and
`\trianglelefteq` to inline and display formulas, native React and problem pictures.
The TeX input and rendering APIs are unchanged.

**0.3.8** lets mounted math recover when `preloadMath()` succeeds after a failed
renderer download. It also corrects sign spacing, row gaps, display fractions,
aligned equations and macro boundaries.

**0.3.7 adds Napkin’s `\implies`, `\bigwedge` and `\bigvee`**, with shared
SVG/MathML/React rendering and structural TeX copying. App repinning remains separate.
**0.3.6 supplies the renderer performance update**, preserving decoded pixels and
the existing geometry, work, SVG and page limits. It ships a portable scanner
compiled from VPM's own C source; no native install step is required. Compressed
PNG bytes differ and can be larger. [Measurements](../packages/vresvg/bench/README.md)
include cold calls and peak process memory, with remaining native-speed gaps stated.
Update the handwritten-page `vresvg` pin to the sibling archive below as well.

An npm registry mirror is planned for the same implementation and versioned API,
including its licenses and provenance. GitHub Release archives remain the current
installation source; the npm mirror has not been published.

VLX versions track its own API. Use its rendering functions directly.
Keep existing legacy source normalization, list
handling, figure descriptions and text-on-error behavior. See the
[React integration example and accessibility checks](../packages/vlx/ACCESSIBILITY.md).

Commit the app's package.json and bun.lock together and use
`bun install --frozen-lockfile` in CI. This release makes the package consumable;
it does not change or deploy the application. Actual reader/browser acceptance
remains recorded separately from the automated Chrome checks.

The release includes `vlx-0.3.10.tgz`, `vresvg-2.6.2.tgz`, `vpngjs-7.0.0.tgz`,
`consumer-package.json`, `release-manifest.json` and `SHA256SUMS`. The manifest
records the committed source and exact archive/source hashes. Assets are
immutable; revisions get new tags and URLs.

```sh
node scripts/pack-vlx-release.cjs --ref COMMIT_SHA --tag vlx-0.3.10 --out /absolute/path/to/empty-output
node scripts/check-vlx-release.cjs /absolute/path/to/output
# After publication:
node scripts/check-vlx-release.cjs /absolute/path/to/output --published
```

The local checker uses npm's dependency override and Bun's exact extracted
archives before public URLs exist. The published checker installs the VLX
URL plus explicit React test peers with fresh npm/Bun caches and no overrides, verifies all three packages against
the manifest, checks frozen installs, CJS/ESM, TypeScript 7 browser consumers,
and a browser build without Node/native/image engines. It runs the Chrome visual,
keyboard and accessibility-tree suite against the installed archive itself.

## Calendar

The calendar packages are distributed as public GitHub Release archives. Their
package versions match the **7.1.3 upstream API baseline**. The current release
contains `vfullcalendar-react`, `vfullcalendar-core` and
`vfull-ui-headless-calendar`. The styling release below also distributes clsx,
Emotion and Stylis replacements.

```sh
bun add vfullcalendar-react@https://github.com/VentiMath/vpm/releases/download/calendar-7.1.3-r5/vfullcalendar-react-7.1.3.tgz
```

The archive pins both VPM dependencies to URLs in the same release. No overrides,
registry account or GitHub authentication are required. React and React DOM
remain peer dependencies; keep the versions selected by your application.
Commit the application's `package.json` and `bun.lock`, and use
`bun install --frozen-lockfile` in CI.

The [calendar release](https://github.com/VentiMath/vpm/releases/tag/calendar-7.1.3-r5)
includes the three archives, `SHA256SUMS` and `release-manifest.json`. The manifest
records the exact source commit, dependency URLs and hashes of shipped files.
A new release gets a new tag and URLs; existing assets must not be replaced.

The `calendar-7.1.3-r5` release retains r3's event-identity fix and corrects
clipped hour labels, cross-row drag dates/durations and repeated-hour DST event
instants. R5 also keeps repeated-hour events visible in day/week views and
computes timed default hours/minutes as elapsed time. All-day defaults and
explicit calendar-day units keep calendar arithmetic. Use `forceEventDuration` when persisting a required end timestamp;
otherwise cross-row duration reset returns a null end, as upstream does. It retains the
replacement of the original renderer with an
independently written implementation of VentiMath's month/week/day workflow.
Its package version remains 7.1.3 to identify the upstream API baseline; the
immutable release tag identifies the revision. The original `calendar-7.1.3`
release remains available and is still the one adopted by VentiMath's checked
main branch. See [adoption evidence](ADOPTION.md).

Read the [calendar API and limits](../packages/vfullcalendar-react/README.md)
before upgrading: this implements the app-used scope, not every upstream
plugin, theme or internal API. FullCalendar 7 uses v7 imports, callback/ref types
and explicit theme stylesheets.

## Preparing a calendar release

Set the three workspace package versions to their upstream baselines and use
`workspace:*` for their local dependencies. From a committed snapshot:

```sh
node scripts/pack-calendar-release.cjs --ref COMMIT_SHA --tag calendar-7.1.3-r5 --out /absolute/path/to/empty-output
```

The packer snapshots only the three committed package directories. It rewrites
internal dependency locations to the release URLs, checks every shipped file
against that snapshot, and writes checksums plus the source manifest. It rejects
uncovered dependencies, version/baseline mismatches and nonempty output folders.
It does not publish or modify the workspace. Ordinary `bun pm pack` archives
are for local conformance checks; use the release packer for public distribution
so VPM dependencies cannot fall back to unclaimed registry names.

Run `node scripts/check-calendar-release.cjs /absolute/path/to/output` to verify
the exact extracted archives and a consumer before creating the release. This
prepublication check installs peers but cannot fetch release URLs until publication.
Run the same command with `--published` afterwards to verify public URLs without
overrides. Both modes run the date regressions on Node/Bun and native Chrome
label/interaction checks against those exact installed archives. The Node CI
job exercises the local archive path on each commit.
After publication, install only the top-level URL in a clean project without
overrides, verify both downloaded dependencies and hashes, build the app's plugin
and CSS imports, and repeat installation with the frozen lockfile.


## clsx and Emotion

The [styling release](https://github.com/VentiMath/vpm/releases/tag/styling-11.14.1)
contains `vclsx` **2.1.1**, `vemotion-react` and `vemotion-cache` **11.14.0**,
`vemotion-styled` **11.14.1**, `vstylis` **4.4.0** and the supporting Emotion
packages, each numbered for its own upstream baseline. These are compatibility
baselines; the package READMEs describe deliberate differences and retained
compatibility code. Macro entries are not provided.

For clsx alone:

```sh
bun add vclsx@https://github.com/VentiMath/vpm/releases/download/styling-11.14.1/vclsx-2.1.1.tgz
```

Use `import clsx from 'vclsx'`, or alias `clsx` to `vclsx` in the application
bundler so dependencies such as MUI use it too. The lite entry is `vclsx/lite`.

For the Emotion stack, the release includes three configuration files:

- `consumer-package.json`: merge its `dependencies` into the application's
  package.json. All 15 packages have exact release URLs; their internal VPM
  dependencies also point to the same release. No overrides or registry login
  are required. Keep the application's React/React DOM versions.
- `vite-aliases.json`: merge into Vite's `resolve.alias`. Original imports,
  including MUI's and JSX runtime subpaths, resolve to the VPM packages.
- `tsconfig-paths.json`: merge into `compilerOptions.paths` in the root
  tsconfig. These paths are relative to that config's directory. They cover
  public type entries, including JSX runtimes and `clsx/lite`.

For example, after saving the alias file beside vite.config.mts:

```ts
import stylingAliases from './vite-aliases.json';

// Merge with the application's existing configuration.
resolve: {
  alias: stylingAliases,
  dedupe: ['react', 'react-dom', 'vemotion-react', 'vemotion-cache'],
}
```

Keep `jsxImportSource: '@emotion/react'` with those aliases, or use
`vemotion-react` consistently. TypeScript's alias mapping preserves
`declare module '@emotion/react'` theme augmentation for VPM imports too.
Configure the same aliases in Vitest and any separate server build. Do not run
original Emotion contexts beside VPM contexts: theme and cache providers must
share a single runtime. Package-manager peer installation may leave upstream
Emotion files in node_modules; the verified bundler aliases prevent those
modules from entering the application bundle.

Remove superseded direct dependencies once their imports resolve through the
aliases. Commit package.json, configuration and bun.lock together; CI uses
`bun install --frozen-lockfile`. This release prepares the libraries for adoption;
it does not itself migrate or deploy VentiMath.

## Preparing a styling release

```sh
node scripts/pack-styling-release.cjs --ref COMMIT_SHA --tag styling-11.14.1 --out /absolute/path/to/empty-output
node scripts/check-styling-release.cjs /absolute/path/to/output
```

The packer snapshots committed sources, checks upstream-aligned versions,
rejects missing dependencies and unexpected archive files, pins internal URLs,
and records SHA-256 hashes. It includes the configuration files in SHA256SUMS.
The check uses the exact extracted archives before publication. After publication,
run it with `--published` to install four roots and resolve the other eleven
packages transitively from public URLs, with a fresh Bun cache and no overrides. Both modes check every shipped source hash,
Node 24/Bun MUI rendering, TypeScript 7 theme augmentation and JSX, a Vite build
containing no original Emotion/clsx/Stylis modules, Chrome theme and RTL updates,
Global cleanup and a frozen lockfile installation. Chrome is required; set
`CHROME_BIN` if it is not on a standard path.

## Floating UI

The [Floating UI release](https://github.com/VentiMath/vpm/releases/tag/floating-0.27.20-r2)
contains six independently implemented packages. Revision `r2` fixes mouse-open
menu selection and Escape routing, and accepts `*-center` as a runtime alias for
centered placement. It uses new immutable URLs; the first release is unchanged.
Install the React entry alone:

```sh
bun add vfloating-ui-react@https://github.com/VentiMath/vpm/releases/download/floating-0.27.20-r2/vfloating-ui-react-0.27.20.tgz
```

Its archive pins all VPM runtime dependencies to public URLs in the same release;
no overrides, npm registry names or authentication are needed. Keep the app's
React and React DOM 19 peers. Commit package.json and bun.lock together.

| Package | Upstream API baseline |
| --- | --- |
| vfloating-ui-react | @floating-ui/react 0.27.20 |
| vfloating-ui-react-dom | @floating-ui/react-dom 2.1.9 |
| vfloating-ui-dom | @floating-ui/dom 1.8.0 |
| vfloating-ui-core | @floating-ui/core 1.8.0 |
| vfloating-ui-utils | @floating-ui/utils 0.2.12 |
| vtabbable | tabbable 6.5.1 |

For VentiMath's direct Tiptap tooltip, popover and dropdown-menu components,
change imports from `@floating-ui/react` to `vfloating-ui-react`. These primitives
currently belong to the documentation editor example. Their cutover alone does
not remove the upstream positioning packages used by MUI/Radix, and no production
bundle reduction is claimed. Positioning,
interaction hooks and callback types come from the same entry. No global alias
is included: MUI/Radix's transitive callers require their own compatibility check.
The React package implements the app-used subset described in its
[contract](../packages/vfloating-ui-react/README.md), not every upstream API.

`consumer-package.json` contains the top-level dependency URL. `SHA256SUMS` and
`release-manifest.json` record the exact source commit, archive hashes, source
hashes and transitive URLs. Release preparation does not migrate or deploy the
application; adoption remains recorded separately in [ADOPTION.md](ADOPTION.md).

```sh
node scripts/pack-floating-release.cjs --ref COMMIT_SHA --tag floating-0.27.20-r2 --out /absolute/path/to/empty-output
node scripts/check-floating-release.cjs /absolute/path/to/output
# After publication:
node scripts/check-floating-release.cjs /absolute/path/to/output --published
```

The public check installs only the React entry and its React peers in a fresh
Bun cache, verifies all six installed packages against the manifest, checks
CJS/ESM/SSR on Node and Bun, compiles TypeScript 7 consumers and runs the mounted
Chrome interaction checks against the original. A frozen-lockfile install must
leave the lock unchanged. Safari/Firefox and assistive-technology behavior are
outside this release's automated verification; test the app's target browsers
as part of its separate cutover.

## TanStack Query

The [TanStack release](https://github.com/VentiMath/vpm/releases/tag/tanstack-5.105.3-r3)
contains `vtanstack-react-query` and `vtanstack-query-core`, both **5.105.3** to
identify their upstream comparison baseline. They independently implement the
[query and mutation APIs VentiMath uses](../packages/vtanstack-react-query/README.md),
not TanStack's entire export surface. Infinite queries, suspense, hydration,
persistence and `useQueries` are outside this release.

Revision **r3** fixes the old-error first render when failed queries remount or
are re-enabled. It retains r2’s notification scheduling for async retry actions, including
reloading partial results and retrying an empty catalog. Cache updates remain
synchronous; React subscriptions use the notification scheduler. The original
release and its assets are unchanged.

Replace the application's existing dependency entry with:

```json
{
  "dependencies": {
    "@tanstack/react-query": "https://github.com/VentiMath/vpm/releases/download/tanstack-5.105.3-r3/vtanstack-react-query-5.105.3.tgz"
  }
}
```

Merge that entry into the existing package.json, retaining other dependencies.
Keep imports from `@tanstack/react-query` unchanged. The dependency key is an
installation alias for the VPM archive; its package name remains
`vtanstack-react-query`. React Devtools also resolves that same entry, so its
provider and hooks share one context. Do not add a second `vtanstack-react-query`
dependency alongside the alias. No Vite alias or TypeScript path mapping is
needed for this recipe. Keep the application's React/React DOM peers.

The React archive pins `vtanstack-query-core` to its sibling release URL. It
requires no registry account, overrides or GitHub authentication. Commit the
resulting package.json and bun.lock together and use `bun install --frozen-lockfile`
in CI. Run application tests before merging the separate consumer cutover.
Preparing this release does not migrate or deploy VentiMath.

The release includes `consumer-package.json`, `release-manifest.json` and
`SHA256SUMS`. The manifest records the source commit, exact dependency URLs and
archive/source hashes. Existing releases are immutable; revisions use a new tag.

```sh
node scripts/pack-tanstack-release.cjs --ref COMMIT_SHA --tag tanstack-5.105.3-r3 --out /absolute/path/to/empty-output
node scripts/check-tanstack-release.cjs /absolute/path/to/output
# After publication:
node scripts/check-tanstack-release.cjs /absolute/path/to/output --published
```

Before publication, npm redirects the core URL to its exact local archive;
Bun checks the extracted archives after installing peers because it cannot
redirect URL dependencies through name overrides. After publication the checker
installs only the top-level URL with a fresh
npm/Bun cache and no overrides. Both modes verify installed source hashes,
module identity, Node 24/Bun query and mutation hooks with unchanged React
Devtools 5.91.3, TypeScript 7 consumers and a Chrome production bundle. The public
check also repeats frozen installs and requires unchanged locks. Set `CHROME_BIN`
if Chrome is not installed at a standard location.

## React transitions for MUI

[react-transition-group-4.4.5](https://github.com/VentiMath/vpm/releases/tag/react-transition-group-4.4.5)
provides the independent explicit-ref transition components used by MUI. Merge
these entries into the app manifest and regenerate its lockfile:

```json
{
  "dependencies": {
    "react-transition-group": "https://github.com/VentiMath/vpm/releases/download/react-transition-group-4.4.5/vreact-transition-group-4.4.5.tgz"
  },
  "overrides": {
    "react-transition-group": "https://github.com/VentiMath/vpm/releases/download/react-transition-group-4.4.5/vreact-transition-group-4.4.5.tgz"
  }
}
```

The override sends MUI's transitive imports to the same package. Preserve existing
React peers and imports; no separate `vreact-transition-group` dependency or Vite
alias is needed. The package adds no runtime dependencies. Unrelated callers may
still require shared Babel helpers or prop-types.

Verified with MUI7.2.0 navigation Collapse, Fade/Grow/Slide/Zoom, button ripples,
and MUI X8.7.0 picker animation, including reduced motion and iframe ownership.
React19.1/19.2, Node24/Bun, TypeScript7 and exact fresh/frozen npm/Bun installs
are checked. Live transitions require `nodeRef`; legacy `findDOMNode`,
`SwitchTransition` and `ReplaceTransition` are not implemented. Review the
[package contract](../packages/vreact-transition-group/README.md) before using
other callers. App adoption and production deployment remain separate.

## JS Cookie

[js-cookie-3.0.8](https://github.com/VentiMath/vpm/releases/tag/js-cookie-3.0.8)
ships the independently written `vjs-cookie` with zero dependencies. Retain the
original import name and override its transitive copies:

```json
{
  "overrides": {
    "js-cookie": "https://github.com/VentiMath/vpm/releases/download/js-cookie-3.0.8/vjs-cookie-3.0.8.tgz"
  }
}
```

The exact archive is checked through fresh/frozen npm and Bun installs, Node 24
and Bun 1.4.4 exports/tests, strict types, and Chrome with unchanged Amplify
CookieStorage. The release also includes `consumer-package.json`,
`release-manifest.json` and `SHA256SUMS`. This does not change or deploy VentiMath.

```sh
node scripts/pack-leaf-release.cjs --leaf js-cookie --ref COMMIT --tag js-cookie-3.0.8 --out EMPTY_DIRECTORY
node scripts/check-leaf-release.cjs RELEASE_DIRECTORY
node scripts/check-leaf-release.cjs RELEASE_DIRECTORY --published
```

## Camelize

[camelize-1.0.1-r2](https://github.com/VentiMath/vpm/releases/tag/camelize-1.0.1-r2)
ships independently written `vcamelize` with zero dependencies. The CSS converter
beneath styled-components keeps its original import name:

```json
{
  "overrides": {
    "camelize": "https://github.com/VentiMath/vpm/releases/download/camelize-1.0.1-r2/vcamelize-1.0.1.tgz"
  }
}
```

Fresh/frozen npm and Bun installs verify the unchanged css-to-react-native 3.2.0
caller, all packed source-file hashes, Node/Bun tests and strict type consumers.
`consumer-package.json`, `release-manifest.json` and `SHA256SUMS` accompany the
archive. This dependency override alone does not establish production bundle
use or application deployment.

```sh
node scripts/pack-leaf-release.cjs --leaf camelize --ref COMMIT --tag camelize-1.0.1-r2 --out EMPTY_DIRECTORY
node scripts/check-leaf-release.cjs RELEASE_DIRECTORY
node scripts/check-leaf-release.cjs RELEASE_DIRECTORY --published
```

Revision r2 preserves Date/RegExp values from other realms, including nested
values and custom type tags. Package version 1.0.1 remains the API baseline;
the original release URLs are unchanged. No caller settings or import changes
are required beyond repinning the override.

## CSS-to-React-Native

[CSS-to-React-Native 3.2.0 revision 2](https://github.com/VentiMath/vpm/releases/tag/css-to-react-native-3.2.0-r2)
contains the independent converter and its complete four-package VPM closure.
For an existing styled-components dependency, preserve its imports and override
only the converter:

```json
{
  "overrides": {
    "css-to-react-native": "https://github.com/VentiMath/vpm/releases/download/css-to-react-native-3.2.0-r2/vcss-to-react-native-3.2.0.tgz"
  }
}
```

A direct consumer can use that same URL as the `css-to-react-native` dependency.
The archive pins `vpostcss-value-parser` 4.2.0, `vcss-color-keywords` 1.0.0 and
`vcamelize` 1.0.1 to this release's URLs; no helper overrides or npm registrations
are required. The camelize archive includes the cross-realm object fix.

The public bytes, source hashes, fresh/frozen npm/Bun installs, CJS/ESM exports,
strict declarations and unchanged styled-components 6.1.17 native caller are
verified. [Compatibility notes](../packages/vcss-to-react-native/README.md)
cover color aliases, comment handling and stricter shorthand validation.
VentiMath's current direct caller is the web iframe `StyleSheetManager`; the
native converter is an installed dependency, not that browser rendering path.
Application adoption remains separate. Performance recordings are noisy and do
not establish a general speed advantage.

```sh
node scripts/pack-css-native-release.cjs --ref COMMIT_SHA --tag css-to-react-native-3.2.0-r2 --out /absolute/empty/directory
node scripts/check-css-native-release.cjs /absolute/directory
node scripts/check-css-native-release.cjs /absolute/directory --published
```

Revision 2 restores `hwb()`, `lab()`, `lch()`, `gray()` and `color()` in
color-bearing shorthands and exposes `transformRawValue` in CommonJS, ESM and
types. Raw whitespace is preserved; trailing-dot numeric strings remain strings.
Unclosed functions and trailing shorthand tokens remain rejected. The 33 unchanged
styled-components/native caller cases and expanded compatibility comparisons pass
against the published bytes on Node and Bun. Update only the URL pin and lockfile;
there are no consumer setting changes. The original release remains available.

## Motion

Keep existing `motion/react` imports and replace the direct `motion` dependency:

```json
{
  "dependencies": {
    "motion": "https://github.com/VentiMath/vpm/releases/download/motion-14.7.0-r2/vmotion-14.7.0.tgz"
  }
}
```

`vmotion-dom` and `vmotion-utils` are pinned to this release's public URLs inside
the archive. No overrides for those packages are needed. React 19.3 is a peer.
Update the lockfile; no animation settings need changing for the verified app
callers. Existing unrelated dependencies and overrides remain as they are.

The release covers VentiMath's entrances, variants/staggering, Material
polymorphic roots and notification-bell controls. Dragging, gestures,
AnimatePresence and layout projection are outside this application subset.
[Scope and differences](../packages/vmotion/README.md) include the explicit
null-leading initial-keyframe and restored custom-root differences. Fresh npm/Bun
installs verify the entire published closure, SSR, declarations and browser
scenarios. App-side acceptance and production deployment are separate.

Revision r2 fixes jsdom computed-style reads of authored non-matrix transforms,
which could throw during animation frames. Matrix validation remains intact.
Only the URL and lockfile change; no animation settings need adjustment.

## Handwritten writeup pictures

`vresvg` is VPM's independently written JavaScript rasterizer. It replaces
upstream `@resvg/resvg-js`; it contains no native resvg addon or platform binaries.
The version 2.6.2 identifies the API baseline, not reused upstream implementation.

For the Functions problem-picture and handwritten-page cutover together, use
these two packages from [VLX 0.3.10](https://github.com/VentiMath/vpm/releases/tag/vlx-0.3.10):

```json
{
  "dependencies": {
    "vlx": "https://github.com/VentiMath/vpm/releases/download/vlx-0.3.10/vlx-0.3.10.tgz",
    "vresvg": "https://github.com/VentiMath/vpm/releases/download/vlx-0.3.10/vresvg-2.6.2.tgz"
  }
}
```

Change the handwritten caller's import to `import { Resvg } from 'vresvg'`, then
remove its upstream `@resvg/resvg-js` dependency and overrides when refreshing the
lockfile. No rendering-option change is needed. The result is VLX → vresvg →
vpngjs, all VPM packages. Their internal release URLs are pinned; no registry
lookup or override is required.

Make the Functions upgrade atomic: VLX 0.2.3 still needs the upstream native
renderer. Versions 0.3.2 and 0.3.3 reject valid long pages at different raster
limits. Version 0.3.4 corrects the geometry accounting while retaining a bounded
path allocation and cumulative work limit. The separate earlier `resvg-2.6.2` release remains
immutable and usable as a compatibility alias, but retaining upstream resvg code
is not part of the intended cutover.

Public installs verify both unchanged application picture callers with synthetic
inputs and external services stubbed. The handwritten API covers
`functions/src/writeupPicture.ts`, not arbitrary SVG/CSS/fonts. See its
[scope and performance](../packages/vresvg/README.md); native resvg remains faster.

## Material

`vmui-material-9.5.0-r4` packages the 100 documented controls, app-used theme
factories and all 22 runtime dependencies. Use the release's
`consumer-package.json` to pin the **VPM names**, including existing VPM Emotion,
Floating UI and transition dependencies, to one coherent release closure:

```json
{
  "dependencies": {
    "vmui-material": "https://github.com/VentiMath/vpm/releases/download/vmui-material-9.5.0-r4/vmui-material-9.5.0.tgz"
  }
}
```

Revision 4 keeps dialogs and popovers open when Escape cancels IME composition.
Buttons, selected list items and pagination can use standard theme tints without
relative CSS colors. The Popper transition support used by date pickers remains
in place. Update all 22 pins together.

The excerpt shows the main package only. Merge the complete consumer manifest
when the app already directly installs VPM styling packages; this keeps theme
and styling contexts shared. Internal dependencies are immutable release URLs,
not unresolved npm package names. React and React DOM remain application peers
on 19.3. No install-time code or upstream Material runtime is included.

Migrate owned imports to `vmui-material` (and its component/styles subpaths).
Third-party MUI X, icons and adapter code may still import original names. The
release includes `vite-aliases.json` and `tsconfig-paths.json` for these callers;
merge them with existing resolver configuration. They are explicit import/type
mappings, not original-name dependency keys. Keep both targets in each path:
declarations first for TypeScript, executable fallbacks second for Bun. Mapping
only to declarations lets Bun fall back to npm; mapping only to JavaScript can
lose inherited add-on types. Type paths assume a root tsconfig;
adjust the relative base if needed. A Node-only consumer of such third-party
code needs its own resolver; Vite aliases do not affect Node resolution.

The current app snapshot passes typecheck and production build with the packed
closure. App-side route review, repinning and deployment remain separate. This
is the documented application subset, not every Material API: default
FilledInput, custom TouchRipple props and System pre-hydration color scripts are
outside scope. Custom nonbutton roots should set `nativeButton={false}` where
ARIA button semantics are required; the default follows Material 9, while the
app's old Material 7 differs. Browser evidence is Chrome, not Safari/Firefox
certification. See [package scope](../packages/vmui-material/README.md).
