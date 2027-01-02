# Firestore loader and REST conversion

The two local packages use the public [protobuf group](../google-wire-conformance).
The loader reads schemas at runtime. Its type-generation CLI and CLI-only
dependencies are outside the Functions profile.

```sh
node scripts/pack-app-release.cjs --family vgrpc-proto-loader --ref HEAD --tag vgrpc-proto-loader-0.8.1 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
```

The local checker installs the real SDKs with the published dependencies.
It then places the packed candidates at their import sites. It verifies all
installed files against the package manifests, excluding Bun's package-manager
marker and nested installs. The external hashes cover sorted pairs of relative
paths and SHA256 values, including package.json, from the published
vprotobufjs-8.8.1 release manifest. The public check uses actual overrides
and no overlay.

For a separate Functions trial, replace only the two unpublished URLs with
absolute file URLs to the staged tarballs. Keep the public protobufjs and
google-logging-utils overrides. Remove the standalone long and lodash.camelcase
overrides **only when switching the loader**. The new loader imports both
by VPM name with exact URLs. Compare against an isolated installation with
the original loader, protobuf and serializer.

```sh
node scripts/google-codecs-conformance/installed-caller.cjs "$CANDIDATE"
node scripts/google-wire-conformance/installed-rpc.cjs "$CONTROL" "$CANDIDATE"
```

Repeat both checks on Bun. The REST checks exercise each GAX resolution,
including the older Firestore API branch. GAX 6 escapes the parentheses in
the default database name. The check compares the decoded URL path.

## January 1 local trial

The isolated Functions trial at 132ebcdd passed typecheck, build and 210
test files. The Bun lock went from 292 to 287 records. Both GAX 6.14.0 and
5.0.8 used the new converters. A production-style npm install resolved
6.18.1 for both paths. Node and Bun matched all 23 Firestore workflow results
and 25 decoded requests on each layout. All checks used synthetic data.

## Published client group

Pack all three packages together to test gRPC without the workspace server.
The client receives prepared service definitions from GAX. It needs no
runtime dependencies and no duplicate loader. The only build/src runtime
files in this archive are VPM metadata, credentials and frame decoding.

```sh
node scripts/pack-app-release.cjs --family vgrpc-js --ref HEAD --tag vgrpc-js-1.14.7 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
node scripts/google-codecs-conformance/client-caller.cjs "$CANDIDATE"
node scripts/google-wire-conformance/installed-rpc.cjs "$CONTROL" "$CANDIDATE"
```

Use the [five public overrides](../../docs/INSTALLATION.md#firestore-grpc-client).
Run `node scripts/check-app-release.cjs "$OUT" --published` for the public verification. The client has no nested
unpublished URL to patch. The tests exercise the installed CJS and ESM
entry points, GAX request construction, decoded documents, int64s, byte
slices and timestamps. The loopback comparison uses an upstream server.

Functions main at ec967ac8 has 302 lock records. Adding the four published
protobuf overrides brought that to 292. The published client group reduced it to
286. Each trial passed typecheck, build and 210 test files. Compared with
the published group, eleven distinct upstream names leave the Functions
graph, including the three replacements, the ordered map and seven CLI
dependencies. Three VPM names enter. Firestore, Firebase and GAX remain
the application callers. No app changes or deployments are part of this check.
