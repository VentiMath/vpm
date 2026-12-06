# vparseurl

Parse and cache HTTP request URLs with zero external runtime dependencies.
`vparseurl` independently implements the current `parseurl` 1.3.3 contract for
Node.js 24+ and Bun. Express, Router, finalhandler and static-file middleware use
these URL fields for routing, mount paths and redirects.

## Use

```js
const parseurl = require('vparseurl');

const request = { url: '/items?limit=10', originalUrl: '/api/items?limit=10' };
parseurl(request).pathname;          // '/items'
parseurl(request).query;             // 'limit=10'
parseurl.original(request).pathname; // '/api/items'
```

ES modules can use `import parseurl from 'vparseurl'`. TypeScript declarations
are included and do not require a Node.js types package in consuming projects.

## API

### `parseurl(request)`

Reads `request.url` and returns a mutable legacy Node.js `Url` object, including
`pathname`, `query`, `search`, `path`, and `href`. Queries remain undecoded strings;
an absent query is `null`, while a trailing `?` produces an empty query string.
The `_raw` field contains the original input.

Repeated calls for the same request and unchanged URL return the same object.
Changing the input string causes a new parse. An undefined URL returns `undefined`
and clears that request's current-URL cache. Other non-string URLs throw `TypeError`.

### `parseurl.original(request)`

Parses `request.originalUrl` when it is a string, using a separate cache. Otherwise
it clears the original-URL cache and falls back to `parseurl(request)`. Rewriting
`request.url` does not invalidate an unchanged original URL.

### `parseurl.clear(request)`

Clears both caches for that request. The next call parses again. Existing returned
objects and the request itself are unchanged. Repeated calls are harmless.

## Improvements and compatibility

- Stores both URL slots in a single private `WeakMap` request record, without adding or trusting
  `_parsedUrl` or `_parsedOriginalUrl` properties on requests.
- Supports frozen, sealed, and non-extensible request objects.
- Keeps cache keys separate from mutable parsed results. Changing `_raw` cannot
  make an old parse match a different request URL.
- Provides explicit cache invalidation and structural TypeScript declarations.
- Independently decomposes ordinary request paths at their first delimiter.
  Paths without a query need one native boundary search; query inputs keep the
  original fragment/whitespace fallback rules.
- Publishes a cache slot only after a successful parse. Failed parsing or a
  throwing input getter cannot corrupt either previously successful slot.

The returned object remains mutable and shared by calls using that cache. This
preserves consumers such as `serve-static`, which edits URL fields before formatting
a redirect. Call `clear(request)` to discard those edits and parse the input again.

Private request cache fields are intentionally unsupported; clearing those fields
does not clear VPM's cache. Use `clear(request)` instead. Missing inputs discard old
cache entries. Passing a pre-parsed `Url` object as `request.url` is intentionally
rejected; request URLs must be strings.

Common request paths retain percent escapes, repeated slashes, and dot segments.
Other inputs use the runtime's legacy `node:url.parse()` to preserve existing
`parseurl` behavior. Switching to the WHATWG `URL` API would change those semantics.
This compatibility parser does not validate destinations or establish that a URL
is safe to fetch; use the [WHATWG URL API](https://nodejs.org/api/url.html#the-whatwg-url-api)
and application-specific validation for that purpose.

## Performance

[Current isolated-process measurements](bench/README.md) compare first requests,
cache hits, URL rewrites and parsing both current/original URLs. Cold-request
cases include request allocation equally for both implementations; they do not
reuse a pool that could accidentally turn first parses into cache hits.
Four fresh comparison pairs alternate order, two identical-source controls measure
noise, and source hashes/raw samples are retained. Short first parses pay for
private cache ownership; a universal speedup is not claimed.

[October measurements](bench/HISTORY.md) used the earlier implementation and
shared-process harness. They are historical, not current speed claims.

## Validation

50 tests on Node 24 and Bun include all 18 unchanged upstream tests and 32 VPM
regression/differential groups. Every UTF-16 code unit is compared in both path
and query positions (131,072 inputs), alongside 2,000 generated inputs. Checks
cover URL getters, nested calls, cache-slot isolation, failures, frozen requests,
explicit invalidation, URL rewrites, redirect formatting, real IncomingMessage
objects and CJS/ESM export identity.

The shared HTTP archive gate installs the complete 40-package Express dependency
closure with npm and Bun, checks this package's six-file contents, and executes
all parser regressions and TypeScript 7 consumers against the installed package.
The Router/Express acceptance suites and offline backend HTTP/caller integration
exercise it through the real middleware. [Verification record](../../scripts/express-conformance/parseurl-verification.json).

```sh
node --test packages/vparseurl/test/*.test.cjs
bun test packages/vparseurl/test
node scripts/express-conformance/archives.cjs
node scripts/integration-offline.cjs
bun scripts/integration-offline.cjs
```

## Distribution and provenance

Version 1.3.3 identifies the upstream compatibility target. This implementation
is not yet released or adopted by VentiMath. Pack the workspace with
`bun pm pack --ignore-scripts` to obtain `vparseurl-1.3.3.tgz`.

The cache and decomposition runtime is independently implemented. Built-in
`node:url` supplies the legacy Url object and fallback parsing; it is not an npm
dependency. No upstream package runtime is shipped or loaded. The unchanged
upstream test/control fixtures are excluded from the archive.
[PROVENANCE.json](PROVENANCE.json) records the verified upstream revision and
fixture hashes. Original reference attribution is retained in [LICENSE](LICENSE).
