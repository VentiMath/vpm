# vtldts

Determine cookie domains in tough-cookie 6.0.1, loaded by jsdom 27.4.
The matching code uses a label index built from the
[Public Suffix List](https://publicsuffix.org/list/). It handles exact
rules, wildcards and exceptions. Configure private rules explicitly to
match the cookie jar.

```js
const { getDomain } = require("vtldts")
const rules = { allowIcannDomains: true, allowPrivateDomains: true }
getDomain("notes.class.github.io", rules) // "class.github.io"
getDomain("github.io", rules) // null
```

The domain, suffix, hostname, subdomain and full parse helpers use
[vtldts-core](../vtldts-core). Inputs are normalized cookie hostnames and
ordinary HTTP(S) links. IPs have no registrable domain. The CLI, per-call
suffix lists, host allowlists and special-use classifications are out of
scope. The cookie jar applies its own special-use policy.

## Data and reproduction

The matching code is MIT licensed. `rules.json` contains the MPL 2.0
[public suffix data](https://publicsuffix.org/list/public_suffix_list.dat),
sorted by section with ASCII rules and precomputed Unicode label spellings. The file retains the
source notice. The December 22, 2026 snapshot has 6,953 ICANN and
3,679 private rules. Its revision and raw SHA-256 are in
[PROVENANCE.json](PROVENANCE.json). There is no runtime download.

To regenerate, run `node build-rules.cjs public_suffix_list.dat` in
this folder with the recorded file. When refreshing, review rule changes,
update provenance and compare against both npm controls. Among the
rules checked, 22 private suffixes such as `amp.pr` are now separate
registration boundaries compared with tldts 7.6.10. The contract
checks that difference for each suffix and two descendants.

[Caller checks](../../scripts/testing-library-conformance#cookie-domains) · [Node and Bun benchmarks](bench/results)
