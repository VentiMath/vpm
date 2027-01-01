# JWT decoding conformance

Controls: current **jwt-decode 4.0.0**, app **3.1.2**. No upstream implementation is copied into the runtime.

`run.cjs` compares 16,248 results across generated mock-user payloads, Unicode, headers, padding, scalar JSON, malformed bytes and input errors. Current error categories match; older error wording is intentionally excluded while its acceptance/rejection and error class are still asserted. Eight fixed regressions cover exports, signature-independent decoding, Unicode/percent text, Latin-1 compatibility, error categories, BOM handling, fresh results, prototype-looking JSON keys and successive user lookups.

The browser fixture runs the same current/app decoding contract with native `atob` and `TextDecoder`, including the app's mock-user ID destructuring. The only app caller is `src/@mock-utils/api/authApi.ts` at the revision recorded in provenance. This is not a production-authentication replacement.

```sh
npm --prefix scripts/jwt-decode-conformance ci --ignore-scripts
node --test packages/vjwt-decode/test/decode.test.cjs
bun test packages/vjwt-decode/test/decode.test.cjs
node scripts/jwt-decode-conformance/run.cjs
bun scripts/jwt-decode-conformance/run.cjs
node scripts/jwt-decode-conformance/types.cjs
node scripts/jwt-decode-conformance/browser.cjs
node scripts/jwt-decode-conformance/archives.cjs
```

TypeScript 7 checks current named and app-default imports in CJS/ESM and bundler modes. Exact archives install cleanly and with frozen locks through npm and Bun, then run on Node and Bun. Benchmarks use separate processes, four balanced pairs and two identical-source controls; see the [report](../../packages/vjwt-decode/bench/results/README.md).

## Site trial

The sole caller imports the decoder as a default export in the development
mock sign-in and refresh handlers. On December 31, 2026, a clean copy of the
[recorded site revision](../../packages/vjwt-decode/PROVENANCE.json) replaced
only `jwt-decode` with a local archive of `vjwt-decode`. It kept the existing
mock signature check and every handler. The typecheck and Vite build passed.

In Chrome, a local page started the site's actual MSW adapter and worker.
Synthetic users had either generated IDs or a supplied Unicode ID. The trial
checked sign-in, the refresh response header, token-based lookup, removal of
the user and missing credentials. The user response excluded the password.
All 41 checks across auth and note operations matched the original app.
The suite explicitly started the development worker. It made no requests to
the live authentication service.

The [application benchmark](../../packages/vjwt-decode/bench/application/README.md)
uses the default ESM export from jwt-decode 3.1.2. It times decoding plus a
lookup in a two-row synthetic table. It excludes signing, verification, network
traffic and service worker startup. The [named export benchmark](../../packages/vjwt-decode/bench/results/README.md)
measures decoding against 4.0.0 separately.

## Installed browser entry

The release check repeats the generated comparisons on the installed package
in Node and Bun. Chrome bundles its default and named imports from each
clean consumer and compares lookup results with the two upstream controls.
The bundler input list must contain the installed ES module. Each run keeps
its browser files in a separate temporary directory.
