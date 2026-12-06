# vexpress

Independent Express **5.3.0**-compatible HTTP applications over VPM packages.
The application factory, settings, request/response methods, view handling and
file-transfer orchestration are implemented in house. Supports Node 24+ and Bun;
verification and benchmarks use Node 24.22.1 and Bun 1.4.4.

```js
const express = require('vexpress')
const app = express()

app.use(express.json())
app.get('/users/:id', (req, res) => {
  res.json({ id: req.params.id, query: req.query })
})
app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ error: error.message })
})
app.listen(3000)
```

ES modules can use `import express, { Router, json } from 'vexpress'`. The default
export creates a callable application accepted by `http.createServer`. This is
an Express 5 counterpart: route syntax follows vpath-to-regexp 8.x and rejected
handler promises enter error middleware. Express 4's removed APIs are not added.

## API and compatibility

- Applications: `use`, all runtime HTTP method names in lowercase, `all`,
  `route`, `param`, settings (`set`, `get`, `enable`, `disable`, `enabled`,
  `disabled`), `engine`, `render`, `listen`, and mounted sub-applications.
- Requests: headers, negotiation, ranges, body/type detection, URL/query/path,
  route parameters, proxy-aware IP/hostname/protocol, freshness and XHR getters.
- Responses: status, headers, send/JSON/JSONP, cookies, negotiation, redirects,
  files/downloads, attachments, links, and view rendering.
- Exports: `application`, `request`, `response`, `Router`, `Route`, and the
  `json`, `raw`, `text`, `urlencoded`, and `static` middleware factories.

Mutable application/request/response prototypes, method overrides, sub-app
inheritance, custom query/ETag functions, custom view engines, and registration
order remain available. The default query parser is simple; extended query
parsing is opt-in. The default weak ETag and `X-Powered-By: Express` header are
preserved for compatibility; `app.disable('x-powered-by')` disables the header.
Cookie parsing, sessions, authentication and template engines remain separate
middleware supplied by the application.

## Correctness contracts

- Registration and setting changes validate before mutation; invalid nested
  handlers, cycles, ETag/query options and trust-proxy hop counts fail atomically.
- Binary views send exactly their byte windows. Content-Length, transfer coding,
  trailers, HEAD and bodyless statuses retain coherent framing.
- Request-header and response-header objects do not read inherited properties.
  Template and format defaults cannot be supplied through prototype pollution.
- File/download headers and render options are copied rather than changed in
  place. View engines settle once, with asynchronous completion for sync engines.
- Application prototype customization, descriptor attributes, symbols, hooks,
  subclass mounting and custom query/ETag functions remain observable.
- Router 2.3.0 matching and diagnostics are provided by the independent `vrouter`.

These include improvements previously made in VPM; they were retained during the
rewrite. They do not imply every condition is still a bug in current upstream.
Dependency-specific error wording remains documented by the acceptance adapter.
Express 4 APIs and upstream's TypeScript inference surface are not a target;
public declarations cover the app-facing VPM API.

## Verification

The Express 5.3.0 suite passes **1,261 tests on Node** and **1,255 on Bun**, with
six documented Bun runtime limits also reproduced by upstream. Existing
assertion adapters cover dependency error wording, not skipped behavior.
There are **47 local regression groups**, including the zero-argument redirect default caught by the broader CI integration gate. The Functions Framework suite passes
**105 tests on each runtime**. An additional nine-request caller gate exercises
unchanged Functions Framework 5.0.2 and firebase-functions 7.4.0 adapters: mounted
parameters, proxy protocol, JSON/raw bodies, errors, ETags, HEAD, 404s, CORS and a
callable response, on VPM and upstream controls.

```sh
node --test packages/vexpress/test/*.test.cjs
bun test packages/vexpress/test
node scripts/express-conformance/run.cjs
bun scripts/express-conformance/run.cjs
node scripts/express-conformance/callers.cjs
bun scripts/express-conformance/callers.cjs
node scripts/express-conformance/archives.cjs
node packages/vexpress/bench/process.cjs
bun packages/vexpress/bench/process.cjs
```

The exact-archive gate verifies the HTTP closure using fresh/frozen npm and Bun
installs, the HTTP/router regressions and route-pattern corpus and real HTTP/callable adapters redirected to installed VPM packages,
ESM/CommonJS identity, and TypeScript 7 consumers. It is an install check, not a
published release or application deployment.

## Performance and remaining work

[Current process-isolated measurements](bench/README.md) compare the independent
runtime with Express 5.3.0. Historical three-way and startup results under `bench/`
describe the retired runtime; they are not current speed claims.

All 28 direct runtime dependencies use VPM names. Some dependency implementations
and `vfunctions-framework` still await their own independent rewrites, so the
entire backend closure is **not yet wholly in house or released**. This package's
independent runtime is complete for the verified scope; consumer release and
VentiMath adoption remain separate steps.
