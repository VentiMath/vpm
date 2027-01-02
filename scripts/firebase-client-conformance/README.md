# Firebase web client checks

Install the exact controls with `npm ci --prefix scripts/firebase-client-conformance --ignore-scripts`.
From the repository root run `node scripts/firebase-client-conformance/util.cjs`
and repeat with Bun. The utility trace checks 512 generated inputs against
`@firebase/util` 1.14.0 and 1.15.4. The runtime tests separately cover malformed
data and late subscriptions, including intentional differences.

Run `node scripts/firebase-client-conformance/component.cjs` and repeat with
Bun for 48 lifecycle traces against 0.7.1 and 0.7.6. The package tests cover
failed initialization, retry and requests that predate singleton registration.

Install the current SDK comparison in isolation with
`npm ci --prefix scripts/firebase-client-conformance/current --ignore-scripts`.
`node scripts/firebase-client-conformance/app.cjs` and its Bun counterpart
compare default and named clients, repeated initialization, service lookup,
conflicts and deletion against 0.14.9 and 0.16.8. The isolated storage check uses
fake-indexeddb to confirm that a daily heartbeat survives recreation and that
different application names or IDs do not share that record.

Run `node scripts/firebase-client-conformance/app-compat.cjs` and repeat with
Bun for 173 observations against 0.5.9 and 0.5.24. These cover the shared
app registry, static helpers, scoped services, error codes and deletion.
Separate unit tests exercise modular deletion followed by name reuse.

Run `node scripts/firebase-client-conformance/archives.cjs util component app app-compat` to pack
the candidates, logger and IndexedDB helper, install in clean npm and Bun directories, reinstall
with frozen lockfiles, compare both module systems, check strict types, and
load each installation in Chrome. The browser scene uses the app's SDK versions.
It verifies client reuse, local emulator settings, sign-out state, log callbacks, a local Firestore batch, database and
storage references and binary data. A content security policy blocks connections.
There are no credentials or remote writes. Bun overrides point at local tarballs to keep installs offline. Signed-in and emulator traffic are
outside this comparison.

`@firebase/component`, `@firebase/util` and the Firebase SDKs in this fixture
are test controls. No upstream files are packed into the VPM libraries.

Run `node scripts/firebase-client-conformance/declarations.cjs app-types` after installing both comparison fixtures. This checks default and named app initialization, logging, the private service entry and type augmentation in strict NodeNext and bundler modes with both ESM and CommonJS consumers. The test packs the declarations, inspects the archive and verifies npm and Bun installs with frozen lockfiles.

Run `node scripts/firebase-client-conformance/declarations.cjs auth-types` to compare the Auth call sites against 0.13.0 and 0.13.2. In addition to the isolated checks, the unchanged compatibility SDK declarations for Auth, Database, Storage and Firestore compile against the app and Auth type packages from each locked installation. The SDK check rejects any fallback to npm copies of these declarations. No credentials or live sessions are used.

Run `node scripts/firebase-client-conformance/declarations.cjs storage-types` for the site's 0.8.3 and the 0.8.5 target. The SDK fixture compiles the upload and checklist sequence against App, Auth and Storage types from a single clean install. Extra tests reject invalid metadata, unsupported string formats and misspelled task events. The upload code is compiled only.

Run `node scripts/firebase-client-conformance/declarations.cjs firestore-types` for 3.0.3 and 3.0.5. The final consumers load all four VPM type packages together. `compat-entry.d.ts` is a test-only entry that exposes the service SDK types under the names used by the site. It prevents the umbrella compatibility namespace from hiding missing members. `web-consumer.ts` checks reads, subscriptions, a registration transaction and batched tag settings. The checks never execute database operations.

Run `node scripts/firebase-client-conformance/upload.cjs` and repeat with Bun.
The 0.14.1 and 0.14.7 controls and VPM upload generated images from zero bytes
to one byte below 5 MiB over loopback. The server checks the actual multipart
body, chunks, offsets and final bytes. Both SDK pairs also exercise 401 and 403.
Run `node --test packages/vfirebase-storage/test/*.test.cjs` and `bun test packages/vfirebase-storage/test/*.test.cjs`
for provider tokens, interruption, invalid receipts, app teardown and redirects.
The tests use synthetic credentials. No Firebase project is required.

## Modular Storage adoption

The standalone [`vfirebase-storage` release](https://github.com/VentiMath/vpm/releases/tag/vfirebase-storage-0.14.7) uses the existing Firebase app.
Change only the upload module import to `vfirebase-storage`. Keep Firebase app
initialization, Auth, the bucket configuration and server rules unchanged.
There is no need to alias Firebase or install a second app or compat registry.
Use the dependency from [the release manifest for consumers](https://github.com/VentiMath/vpm/releases/download/vfirebase-storage-0.14.7/consumer-package.json).

Run `node scripts/firebase-client-conformance/upload-chrome.cjs` with the
comparison dependencies installed. The test signs a synthetic user in through
the Firebase Auth SDK, uploads generated files, then signs out. The loopback
server checks the identity, request sequence and uploaded bytes. It models
the signed-in, image-only, strictly below 5 MiB write policy. It does not
exercise a deployed project or evaluate a rules file.

The application check on December 20 used the packed 0.14.7 client, React
19.3.1 and Firebase 12.10.0. The complete frontend typecheck passed before
and after changing the import. In Chrome the real traveler hook and Firebase
initializer agreed with the original client on all seven scenarios.

| Input | Expected result |
| --- | --- |
| 1 KiB JPEG | Store the acknowledged path on the current traveler |
| 5 MiB minus one byte, HEIC | Store the acknowledged path for the selected student |
| Exactly 5 MiB | Refuse the write and skip the checklist |
| PDF | Refuse the write and skip the checklist |
| Successful PNG upload followed by a rejected checklist update | Surface the save error |
| Signed out | Refuse the write and skip the checklist |
| Missing trip | Skip both requests |

The application run used local identity, storage and checklist responses.
The caller still owns checklist updates. If the update fails after upload,
the object may already exist.

### Package checks

Set `OUT` to a fresh output directory and `REF` to the source commit.
The release check verifies hashes, fresh and frozen installs, both module
formats, strict declaration consumers, client tests and Chrome against the
installed archive. After publishing, rerun with `--published` to check the
public assets and install directly from the release.

```sh
node scripts/pack-app-release.cjs --family vfirebase-storage --ref "$REF" --tag vfirebase-storage-0.14.7 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
```

## Modular authentication

The standalone [vfirebase-auth 1.13.13 release](https://github.com/VentiMath/vpm/releases/tag/vfirebase-auth-1.13.13)
uses the existing Firebase app. To reproduce the [archive checks](../release-verification/2026-12-20.json),
choose an empty output directory and run the following commands.

```sh
node scripts/pack-app-release.cjs --family vfirebase-auth --ref 7960845a --tag vfirebase-auth-1.13.13 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
node scripts/check-app-release.cjs "$OUT" --published
```

The fixtures install @firebase/auth 1.12.1 and 1.13.13 separately. The
comparison runs each SDK in a separate process so registrations cannot
overlap. All accounts, tokens and provider responses are synthetic.

```sh
node scripts/firebase-client-conformance/auth.cjs
bun scripts/firebase-client-conformance/auth.cjs
node --test packages/vfirebase-auth/test/*.test.cjs
bun test packages/vfirebase-auth/test/*.test.cjs
node scripts/firebase-client-conformance/auth-chrome.cjs
node scripts/firebase-client-conformance/archives.cjs util component app app-compat auth
```

The Node and Bun comparisons cover nine sign-in, linking, refresh and error
outcomes, nine auth-state observations and fourteen requests. Unit tests
include sign-out during refresh, stale login responses, guest sessions,
provider collisions and authenticated uploads.

Chrome exercises direct Google and Apple ID tokens with no popup resolver,
signing in with each provider and linking the other. A simulated button and
Apple SDK feed the real browser helpers. The local service compares the Apple
nonce digest to the original, checks that linking uses the existing Firebase
ID token and verifies that neither direct path uses a redirect session.
The loopback ID token benchmarks measure the credential exchange and account
lookup without provider UI or external traffic.

Chrome runs twelve reload phases. Firebase 12.10.0 creates a session, VPM
restores it, exercises the popup lifecycle with simulated GET and POST
callbacks and uploads an image. Firebase then restores the VPM session and
signs out. VPM verifies that it stayed signed out. Repeat for IndexedDB,
local storage and session storage. A second browsing context checks refresh
and sign-out for both shared stores. The archive checks repeat the browser
flow on fresh, locked npm and Bun installations.

A December 20 application snapshot type-checked after switching its Auth
imports and mock specifiers. All 33 targeted Auth and header tests passed with
isolated test files. Seven traveler-hook cases also matched the original client
using VPM Auth and Storage together with local services. Real provider consent,
redirect registration, deployed Firebase rules and native device sessions are
outside this local check. See the [direct browser setup](../../packages/vfirebase-auth/README.md#direct-browser-tokens) and [optional popup setup](../../packages/vfirebase-auth/README.md#web-popup-setup)
before testing a deployed application.

## Modular App with the released web clients

The `vfirebase-app` release family contains App, `vfirebase-component`,
`vfirebase-logger`, `vfirebase-util` and `vidb`. Only App is a direct pin.
The release check installs the existing Auth and Storage releases as test
clients. It checks one registry across CommonJS and ES modules and runs
the browser comparison against the original client. The candidate uses
the installed App, Auth and Storage entries, including the Auth callback.
The comparison page keeps the original App entry.

For an isolated site install, set `VAPP_BROWSER`, `VAUTH_BROWSER` and
`VSTORAGE_BROWSER` to the absolute paths of the three installed `index.mjs`
files and `VAUTH_CALLBACK` to the installed Auth `callback.cjs`. Run
`node scripts/firebase-client-conformance/auth-chrome.cjs`.
The browser uses local stand-ins for the service and provider endpoints.
