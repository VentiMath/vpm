# Storage and Firestore helper trial

The [vduplexify 4.1.3 release](https://github.com/VentiMath/vpm/releases/tag/vduplexify-4.1.3)
provides [six overrides](../../docs/INSTALLATION.md#storage-and-firestore-helpers)
checked together in isolated Functions installations.

| Package | Installed caller check |
| --- | --- |
| `vprojectify` | Storage project IDs in URLs, query parameters, JSON and multipart bodies |
| `vpromisify` | Storage two-page prefix listing and error identity in promise and callback forms |
| `vduplexify` | Storage streamed uploads and delayed client and bidirectional writes in Google GAX |
| `vmime` | Storage upload and compose metadata, explicit content types and extension inference |
| `vfast-deep-equal` | Firestore binary equality, Firebase Admin app reuse and Ajv object and array constraints |
| `vbase64-js` | UTF-8 and URL-safe conversion on Google Auth's browser adapter, exercised explicitly |

The Bun install included GAX 5.0.8 and 6.14.0 and Google Auth 10.5.0 and 11.3.2.
The fresh npm production install selected GAX 6.18.1 and Google Auth 11.4.1.
Both passed the caller checks on Node 24 and Bun 1.5.0. The browser codec
check establishes behavior of the installed adapter. It does not measure
server-side use. MIME 4 reports JavaScript as `text/javascript` where MIME 3
reported `application/javascript`. Explicit writeup metadata was preserved.

With the three earlier SDK release groups installed, this trial reduced
Functions lock records from 307 to 302. Typecheck, build and all 210 test
files passed. No app manifest or deployment was changed.

## Local archive check

Run from the workspace root on a committed revision. Use an empty directory.

```sh
node scripts/pack-app-release.cjs --family vduplexify --ref HEAD --tag vduplexify-4.1.3 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
```

The local check overlays packed files on new and frozen npm and Bun installs
and checks resolution from each importer. To verify the published files, pack
from the tagged commit and add `--published` to the check command. The caller checks also run against an existing scratch
installation using `node scripts/storage-helpers-conformance/installed-caller.cjs "$HOST"`
or the same command with Bun.
