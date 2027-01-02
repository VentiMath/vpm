# Firestore SDK install checks

## Published application group

Use `node scripts/pack-app-release.cjs --family vgoogle-cloud-firestore --ref <commit> --tag <tag> --out <empty-directory>`.
Run `node scripts/check-app-release.cjs <directory>` before publication and
repeat with `--published`. The checker includes optional dependencies, hashes
both Auth import paths, and checks shared VPM clients, signed reads, catalog
predicates and document message reflection. [Install all six clients](../../docs/INSTALLATION.md#firestore-and-storage-sdks)
as one group. The following smaller fixture exercises original SDK callers
independently of the released wrappers.

## GAX-only control

The application archive group combines the Firestore runtime of
`vgoogle-gax`, `vgoogle-auth-library` and the tracing profile of
`vopentelemetry-api`. The workspace retains a broader surface. Admin clients,
long-running operations and telemetry metrics are outside the application
contract.

Pack a committed snapshot with `scripts/pack-app-release.cjs --family vgoogle-gax`.
Run `node scripts/check-app-release.cjs <directory>` before publication and
repeat with `--published` afterwards. The installed caller exercises both
generated SDK imports, real schema loading, a local REST response, and the
Firebase Admin bucket and document factories. The checks require one
transport stack. Copy `installed-types.ts.txt` into the consumer as a TypeScript
source file to check its aliases with full declaration checking.

For the GAX-only control, merge its consumer overrides with the
unrelated application overrides. Keep the direct `protobufjs` and `gaxios`
overrides for SDK imports. The package dependencies supply the gRPC clients,
serializer, metadata and logging, so their old standalone overrides can be
removed at that point. A later replacement of the Firestore and Storage clients
changes the set again. Count the packages in a newly resolved lockfile.

The local Functions trial kept the original Firestore and Storage callers.
Its lockfile went from 286 entries with the gRPC group to 239. The two local
package managers each passed the loopback test on Node 24 and Bun 1.5 with
23 result comparisons and 25 decoded requests. The Bun install also passed
type checking, the build and 210 test files. These are isolated consumer
results. No cloud credentials or live database were used.

## Storage and document client trial

The combined profile installs the VPM Storage, Firestore and Firestore API
clients alongside the above group. The document client profile is assembled
by `document-profile.cjs` and excludes the generated Admin implementation.
The unchanged Functions calls matched the same 23 results and 25 requests
on fresh and frozen npm and Bun layouts. The Bun lockfile contained 222
records and 210 distinct package names. The 210-file Functions suite,
build and type check passed on this layout as well. Both the local preview and public URLs passed.

Run `node scripts/google-firestore-sdk-conformance/signed-urls.cjs <install-root>`
and repeat with Bun. The check uses an ephemeral key to verify default and
V4 read signatures through both Firebase Admin and the direct client. It
also checks that the bucket class is shared across these callers. Run the
document client type fixture from `document-types.ts.txt` in this layout.
