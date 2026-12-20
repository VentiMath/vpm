# Firebase web client checks

Install the exact controls with `npm ci --prefix scripts/firebase-client-conformance --ignore-scripts`.
From the repository root run `node scripts/firebase-client-conformance/util.cjs`
and repeat with Bun. The utility trace checks 512 generated inputs against
`@firebase/util` 1.14.0 and 1.15.4. The runtime tests separately cover malformed
data and late subscriptions, including intentional differences.

Run `node scripts/firebase-client-conformance/component.cjs` and repeat with
Bun for 48 lifecycle traces against 0.7.1 and 0.7.6. The package tests cover
failed initialization, retry and requests that predate singleton registration.

Run `node scripts/firebase-client-conformance/archives.cjs util component` to pack
both candidates and the logger, install in clean npm and Bun directories, reinstall
with frozen lockfiles, compare both module systems, check strict types, and
load each installation in Chrome. The browser scene uses the app's SDK versions.
It verifies sign-out state, log callbacks, a local Firestore batch, database and
storage references and binary data. A content security policy blocks connections.
There are no credentials or remote writes. Signed-in and emulator traffic are
outside this comparison.

`@firebase/component`, `@firebase/util` and the Firebase SDKs in this fixture
are test controls. No upstream files are packed into the VPM libraries.
