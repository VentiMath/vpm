# UUID integration checks

The [browser entry](../../packages/vuuid/README.md#browser-record-ids) covers
the single UUID 11.1.0 import in the development mock record helper. The
server entry retains UUID 9.0.1 semantics. A global override of UUID 11 is
outside this scope.

## Site trial

On December 31, 2026, an isolated checkout of the [recorded site revision](../../packages/vuuid/PROVENANCE.json)
used local archives of `vuuid` and `vjwt-decode`. The UUID change replaced
the direct dependency and changed the source of the named v4 import to
`vuuid/v4`. The app kept its existing ID selection logic. The Bun 1.5.0
lockfile replaced just two records and retained 777 in total.

The typecheck, Vite build and 46 targeted tests in seven files passed with
the original and replacement dependencies. A local Chrome page exercised the
app's mock worker with synthetic accounts and notes. All 41 checks matched,
including missing, empty and supplied IDs, distinct generated v4 IDs, note
updates, retrieval, deletion and the [token lookup trial](../jwt-decode-conformance/README.md#site-trial).
These checks concern development mocks only.

## Reproduce the public checks

Run from the repository root with Chrome available.

```sh
npm --prefix scripts/uuid-conformance ci --ignore-scripts
npm --prefix scripts/consumers ci --ignore-scripts
npm --prefix scripts/google-http-conformance ci --ignore-scripts
node --test packages/vuuid/test/*.test.cjs
bun test packages/vuuid/test/*.test.cjs
node scripts/google-http-conformance/uuid.cjs
bun scripts/google-http-conformance/uuid.cjs
node scripts/uuid-conformance/archives.cjs
```

The archive runner checks fresh and locked npm and Bun installs, CommonJS
and ES modules, and TypeScript 7 with NodeNext and bundler resolution.
Chrome creates 512 IDs per case and checks uniqueness, format and supplied
IDs with and without native `randomUUID`. The VPM entry must also reject
generation without a Web Crypto source. The browser bundle excludes Node
crypto and the server package entry.

The [application benchmark](../../packages/vuuid/bench/application/README.md)
times the v4 import and the caller's row construction. The [server benchmark](../../packages/vuuid/bench/results/README.md)
uses the older server dependency as its control.

The browser check also resolves the bundled input to the exact installed
`vuuid/v4` file. Mixed rows preserve existing Unicode IDs on repeated edits.
In a browser without Web Crypto, an existing row can still be used while
a request for a new ID fails explicitly.
