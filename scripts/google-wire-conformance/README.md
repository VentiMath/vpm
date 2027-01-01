# Firestore transport checks

The candidate uses three new archives for `protobufjs`, `long` and
`lodash.camelcase`. The fourth override reuses the public
[Google HTTP logging helper](https://github.com/VentiMath/vpm/releases/tag/vgaxios-8.3.2)
for both GAX and Auth versions. Leave the Google HTTP, XML and Storage
overrides in place. The three new URLs are local release candidates only.

## Application archive

The protobuf package retains its full compatibility fixture in the workspace.
The SDK release limits the public entry points to full, light, minimal,
descriptor, Google schemas and package metadata. It excludes the legacy
runtime, ProtoJSON, text-format and debug extensions. The app uses the
separate proto3-json-serializer package through GAX.

Run from a committed checkout with an empty output directory.

```sh
node scripts/pack-app-release.cjs --family vprotobufjs --ref HEAD --tag vprotobufjs-8.8.1 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
```

The verifier checks new and frozen npm and Bun installs, resolves each import
from its owner, and exercises the installed graph on Node and Bun. Only the
local check overlays the unpublished archives. The public URL check uses
`--published` after a release.

## Functions comparison

For two isolated Functions installs, keep the control on the original
transport dependencies. Apply the candidate overrides to the other.
Pass the directories containing their package manifests.

```sh
node scripts/google-wire-conformance/installed-caller.cjs "$CANDIDATE"
node scripts/google-wire-conformance/installed-rpc.cjs "$CONTROL" "$CANDIDATE"
```

Repeat with Bun. The loopback server uses the control decoder for both runs.
The comparison checks 23 workflow results and 25 decoded RPCs, including
transactions, bulk writes and Watch. It requires no live credentials or cloud
connection. The integer checks use cross-module `Long.isLong` recognition
and cover signed, unsigned and zigzag limits. The logging check runs separately
to isolate static logger initialization and sink changes.
