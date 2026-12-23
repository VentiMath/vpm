# vtldts-core

Host extraction and registrable domain boundaries for `vtldts`. The
cookie caller supplies a normalized hostname and requests ICANN and
private rules. The caller provides the suffix lookup function, so the
core ships without a rule table.

```js
const { getEmptyResult, parseImpl, fastPathLookup } = require("vtldts-core")
const result = parseImpl("notes.example.org", 3, fastPathLookup, undefined, getEmptyResult())
result.domain // "example.org"
```

The example uses a shortcut for common single-label ICANN suffixes.
Use `vtldts.getDomain` to consult the whole rule set. Parsing clears
each result before reuse, including early exits on malformed hosts.
The stage selects the hostname, suffix, registrable domain, subdomain
or full result. Numeric host detection follows the runtime URL parser,
including compact IPv4 forms. As in tldts-core 7.6.10, empty input
leaves `isIp` unset. The 7.0.25 control sets it to false.

Designed for the jsdom cookie jar on Node and Bun. General URL validation,
custom suffixes, special-use detection, caller-defined host allowlists and
arbitrary mixed inputs are outside this contract.

[Caller checks](../../scripts/testing-library-conformance#cookie-hostnames) · [Node and Bun benchmarks](bench/results)
