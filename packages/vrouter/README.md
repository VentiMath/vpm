# vrouter

Independent Express-compatible routing, targeting `router` 2.3.0. Supports Node.js 24+ and Bun.
Public declarations are included and do not require ambient Node or browser types.

```js
const Router = require('vrouter')
const router = Router({ mergeParams: true })

router.param('id', (req, res, next, id) => {
  req.params.id = id.toUpperCase()
  next()
})
router.get('/users/:id', (req, res) => res.end(req.params.id))
router.use((error, req, res, next) => {
  res.statusCode = error.status || 500
  res.end(error.message)
})
// Pass router(req, res, next) to your HTTP server or middleware stack.
```

ES modules can use `import Router, { Route } from 'vrouter'`. Both `Router()` and
`new Router()` return callable routers. `Router.Route` constructs an individual
route. The TypeScript factory accepts request and response type parameters, for
example `Router<IncomingMessage, ServerResponse>()` when using your own Node types.

## API and compatibility

- `Router({ caseSensitive, strict, mergeParams })`: the familiar routing options.
- `router.use([path], ...handlers)`: middleware with optional mount prefix;
  nested handler arrays are supported. Paths may be strings, RegExp objects or
  arrays. String routes follow the vpath-to-regexp 8.x-compatible syntax.
- `router.METHOD(path, ...handlers)` and `router.all(path, ...handlers)`:
  case-insensitive method names from the runtime's `node:http.METHODS`, exposed
  in lowercase. `router.route(path).get(...).post(...)` shares one route.
- `router.listRoutes()`: ordered registered paths/methods and mounted routers.
- `router.param(name, fn)`: parameter callback `(req, res, next, value, name)`;
  callbacks may edit `req.params` and are memoized per request/value.
- Normal handlers receive `(req, res, next)`; error handlers have four arguments,
  `(error, req, res, next)`. Throws and rejected promises enter error routing.
  Fulfillment does not call `next()` automatically. Thenables remain supported
  with the upstream deprecation warning.
- `next('route')` skips the current route; `next('router')` exits the router.
  HEAD falls back to GET, and OPTIONS gets an automatic Allow response when no
  handler responds. Nested routers restore URL prefixes and parent request state.

## Implementation and differences

The runtime is independently written. Each match returns its own parameters,
keys, concrete path and registered pattern; a layer no longer stores per-request
`params`, `path` or `keys`. Frozen layers and overlapping asynchronous requests
work without shared match state. This follows Router 2.3.0's contract; callers
that inspect the old 2.2 private fields must use the match result instead.

The `express.router.request` diagnostics channel reports middleware, parameter
callbacks and error handlers, including promise settlement and bound async
stores. The unsubscribed path preserves the original `next` identity. `vdebug`
retains the router, router:layer and router:route namespaces. Handler and parameter thenable warnings have distinct call sites, preserving both messages and repeat suppression.

Other retained correctness contracts:

- Registration validates all handlers before changing the stack. Deep arrays
  flatten iteratively, cycles fail, and deep synchronous dispatch yields.
- RegExp source/flags are snapshotted; global/sticky state and caller `lastIndex`
  remain isolated. Capture names and prototype-like parameter names are safe.
- A thenable's `then` accessor is read once and called with its original receiver.
  Fulfillment callbacks are functions, as required by the current upstream API.
- Parameter memoization, numeric merging and mount restoration belong to each
  request. Middleware URL rewrites retain the correct mount slash and query.
- Pathname parsing is cached only for the current URL within one dispatch.

The scheduling threshold is 64 synchronous dispatches. Arbitrary application
RegExp patterns can still backtrack; this package does not make them safe by
construction. Public types cover VentiMath's handlers and route inspection,
without depending on npm Node declarations.

## Verification

On Node 24.22.1, Router 2.3.0's **884 unchanged acceptance tests** pass. Bun
1.4.4 passes **883**, with one `OPTIONS *` test pending because its HTTP server
rejects the request before a handler runs; upstream has the same limitation.
The historical 2.2.0 acceptance suite and **55 local regression groups** are
retained. Test fixtures are hash-verified and excluded from package archives.

```sh
node --test packages/vrouter/test/*.test.cjs
bun test packages/vrouter/test
node scripts/router-conformance/run.cjs --current
bun scripts/router-conformance/run.cjs --current
node scripts/router-conformance/run.cjs
node scripts/express-conformance/archives.cjs
node packages/vrouter/bench/process.cjs
bun packages/vrouter/bench/process.cjs
```

The archive gate installs the complete Express/router closure with fresh and
frozen npm/Bun installs, runs the HTTP/router regressions and route-pattern corpus and real HTTP/callable adapters from those archives,
and checks ESM/CommonJS identity and TypeScript 7 consumers.

## Performance and availability

[Current process-isolated measurements](bench/README.md) compare the independent
runtime with Router 2.3.0, including identical-source controls. Older `compare.cjs`
and `pathnames.cjs` results describe the retired runtime and are historical only.

Runtime dependencies: `vdebug`, `vdepd` and `vpath-to-regexp`. No package release
or VentiMath deployment is implied by these checks. The broader HTTP closure
still has independently tracked rewrite and release work.
