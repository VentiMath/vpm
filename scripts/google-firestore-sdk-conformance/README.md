# Firestore SDK install checks

The application archive group combines the Firestore runtime of
`vgoogle-gax`, `vgoogle-auth-library` and the tracing profile of
`vopentelemetry-api`. The workspace retains a broader surface. Admin clients,
long-running operations and telemetry metrics are outside the application
contract. Keep the existing SDK versions until a coordinated group is published.

Pack a committed snapshot with `scripts/pack-app-release.cjs --family vgoogle-gax`.
Run `node scripts/check-app-release.cjs <directory>` before publication and
repeat with `--published` afterwards. The installed caller exercises both
generated SDK imports, real schema loading, a local REST response, and the
Firebase Admin bucket and document factories. The checks require one
transport stack. Copy `installed-types.ts.txt` into the consumer as a TypeScript
source file to check its aliases with full declaration checking.

When adopting this group in Functions, merge its consumer overrides with the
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
