# vfunctions-framework

An independent implementation of HTTP, CloudEvent and legacy event functions
targeting `@google-cloud/functions-framework` **5.0.5**. Verified with the 5.0.2
consumer suite and the 5.0.5 suite on Node 24 and Bun. Includes TypeScript declarations.

```js
const { http, cloudEvent } = require('vfunctions-framework')

http('hello', (req, res) => {
  res.json({ message: 'Hello', executionId: req.executionId })
})

cloudEvent('created', async event => {
  console.log(event.id, event.data)
})
```

ES modules use `import { http, cloudEvent } from 'vfunctions-framework'`.
Registered functions are selected by name. Exported functions also work, including
nested targets such as `handlers.hello`, CommonJS modules, `.mjs` files and
packages with `"type": "module"`.

## Running and testing

After installing a packed package and its VPM dependencies, use the
`vfunctions-framework` executable:

```sh
vfunctions-framework --source=. --target=hello --port=8080
```

The [release manifest for consumers](https://github.com/VentiMath/vpm/releases/download/vfunctions-framework-5.0.5/consumer-package.json)
pins the Framework and Stripe archives. Install the host under the
[buildpack key](#google-buildpack-integration) for Firebase Functions.
Its five dependencies resolve to VPM archives directly. Applications
using only the host can omit the Stripe pin. The
[archive gate](../../scripts/check-media-archives.cjs) demonstrates isolated npm
and Bun installation of the complete dependency tree.

| CLI option | Environment variable | Default |
| --- | --- | --- |
| `--source` | `FUNCTION_SOURCE` | Current directory |
| `--target` | `FUNCTION_TARGET` | `function` |
| `--port` | `PORT` | `8080` |
| `--signature-type` | `FUNCTION_SIGNATURE_TYPE` | `http` |
| `--timeout` | `CLOUD_RUN_TIMEOUT_SECONDS` | `0` (disabled) |
| `--log-execution-id` | `LOG_EXECUTION_ID` | `false` |
| `--ignored-routes` | `IGNORED_ROUTES` | Default HTTP favicon/robots exclusions |

CLI values take precedence. Signature types are `http`, `event` and `cloudevent`;
a registered handler's signature takes precedence over the configured type.
An empty ignored-routes value disables exclusions; a nonempty value is an
Express 5 route expression. `--help` prints usage. Both `vfunctions-framework` and
`functions-framework` start the same CLI.

```js
const { getFunction, getTestServer } = require('vfunctions-framework/testing')
require('./index.js') // registers hello

const handler = getFunction('hello')
const server = getTestServer('hello')
server.listen(8080)
// Close the server when the test finishes.
```

`getFunction` returns the handler or `undefined`; `getTestServer` throws for an
unknown name and otherwise returns an unstarted native HTTP server. It can be
used with an HTTP testing client. The testing subpath also supports ESM imports.

## Behavior and deliberate differences

The framework preserves JSON, text, form and binary parsing, `req.rawBody`,
execution/trace context, structured and binary CloudEvents, legacy background
events, Pub/Sub emulator requests and the upstream Google event conversions.
Callback and promise event handlers remain supported. HTTP handlers write their
own responses. CloudEvent and legacy handlers return a value or call their
completion callback; a missing result produces 204.

Changes from the pinned upstream framework:

- Five direct VPM dependencies replace seven upstream dependencies. Public types
  use structural HTTP and CloudEvent interfaces, removing `@types/express` and
  the runtime-installed CloudEvents SDK. They are not the SDK's validator or a
  reproduction of every ambient Node/Express type member.
- Concurrent first requests share one correctly initialized async-context store.
  Logging respects Buffer/Uint8Array slice boundaries, handles JSON scalars and
  invalid labels, preserves write encodings outside request context, and can be
  enabled repeatedly without wrapping streams again.
- HTTP handlers catch rejected thenables, promises from other realms and throwing
  `then` getters. Ordinary return values avoid promise allocation; actual
  thenables retain deferred invocation, once-read getters and first-settlement
  behavior. Event completion binds to the request's captured domain instead
  of the process-global `process.domain`; synchronous errors are caught explicitly.
  This fixes the upstream event-handler failures reproduced on Bun 1.4.0.
- Handler registration requires a string name and callable handler. Export lookup
  follows own properties and handles null intermediates. Existing registrations
  can still be replaced by registering the same name again.
- A timeout is an idle-socket cancellation signal, **not an execution deadline**.
  `req.abortController.signal` remains live after the request body ends; response
  completion removes the request listeners and preserves the server's idle
  keep-alive timer on a reused connection. Disconnects
  abort unfinished work. Handlers must observe the signal and finish their work.
  Timeout values must be integer seconds from 0 through 2,147,483; suffixes,
  fractions and timer-overflow values are rejected.
- Non-POST requests to event endpoints return 404 before event conversion.
  Conversion tables check own event-type entries. Global middleware no longer
  performs unnecessary wildcard capture; user-handler route parameters remain.
- Body parsing dispatches directly to the matching VPM parser, replacing five
  parser middleware layers with one. Known media types receive an exact ASCII
  match with ASCII-only optional whitespace and own-header lookup; that check
  is performed once. The selected reader checks the original header's complete
  parameters, charset, framing, encoding and limits, and captures `req.rawBody`.
  Unknown or malformed media types retain the checked binary-parser fallback.

The upstream 1 GiB parser limit, proxy-trust setting, disabled ETags and disabled
`X-Powered-By` header are retained. Those defaults assume the usual deployment
layer applies its own request limits and proxy boundary. The CLI closes connections
on a fatal process error without blaming the most recent request. Embedded
servers leave process shutdown to their host.
Cloud deployment configuration and application migration remain separate work.

## Dependencies and verification

Direct dependencies: `vbody-parser`, `vexpress`, `vminimist`, `von-finished`, and
`vread-package-up`. The complete tree contains **42 external VPM packages**.
The pinned upstream consumer installation has **126 external package instances**
reachable through its declared dependencies, including declaration-only and
SDK branches; this is an installed graph comparison, not a count of modules
loaded for every request.

The package regression suite covers request isolation, body bytes, thenables,
events, CLI startup, loaders, logging and real timeout cancellation. The verified
[upstream suite](../../scripts/framework-conformance/README.md) runs all 105
5.0.2 tests and all 106 tests from 5.0.5 on both Node and Bun without assertion changes or skips.
The [shared integration gate](../../scripts/integration.cjs) runs Firebase handlers
through this implementation. Archive checks cover npm/Bun installation, executable
packaging, CJS/ESM imports, HTTP serving and TypeScript 7 consumers.
See [current repository verification](../../IMPROVEMENTS.md#current-verification)
for aggregate counts.

## Google buildpack integration

[Google’s Node buildpack](https://github.com/GoogleCloudPlatform/buildpacks/blob/main/cmd/nodejs/functions_framework/lib/lib.go)
looks for the literal dependency key `@google-cloud/functions-framework` and runs
`node_modules/.bin/functions-framework`. Use that key for the VPM archive in
a buildpack project. Its internal name remains `vfunctions-framework`. Use
the install key for any imports and avoid installing a second host. The
[install check](../../scripts/framework-conformance/installed.cjs) verifies
both executable names resolve to the same file after fresh and frozen installs.

A local Firebase SDK trial replaced the host and removed the six overrides
used by its predecessor. The Functions lockfile went from 173 to 132 records.
All 210 test files passed. Firebase CLI discovery matched all 73 endpoints
and three parameters on both the Bun build and the production npm install.
The buildpack command loaded the compiled webhook and rejected GET before
any payment or database access. Hosted deployment remains a separate check.

## Measurements

The [application benchmarks](bench/integration/README.md) also verify the
original bytes of a formatted UTF-8 JSON webhook on each round trip.


The [paired benchmarks](bench/README.md) cover complete local requests with
connection reuse, including body parsing and the response. See the
[verification record](test/verification.json) for source and result hashes and
[provenance](PROVENANCE.json) for the upstream comparison inputs.
