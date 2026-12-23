# vwhatwg-url

URL records and window constructors for jsdom 27.4, covering the VentiMath
test suite’s links, application origins, preview windows and history changes.
The implementation uses the Node 24 and Bun runtime URL state machine,
including its domain processing. It has no npm dependencies.

```js
const { parseURL, serializeURL } = require("vwhatwg-url")
const baseURL = parseURL("https://example.org/lessons/unit/")
const problem = parseURL("../problem/42?mode=print#top", { baseURL })
serializeURL(problem) // "https://example.org/lessons/problem/42?mode=print#top"
```

Each parse produces an independent mutable [URL record](https://url.spec.whatwg.org/#concept-url).
It preserves empty query and fragment delimiters and represents IPv4 as an
integer, IPv6 as eight words and opaque paths as strings. `basicURLParse`
also accepts the component states used by jsdom setters. As in those
setters, initialize the path or query/fragment field to an empty array or
string before appending replacement input. Serialization reads the current
record. The `webidl2js-wrapper` subpath supplies the two installers jsdom
uses, with isolated window prototypes and live search parameters.

The application control is whatwg-url 15.1.0, compared alongside 17.3.2.
This scope excludes diagnostic validation APIs, non-UTF-8 query encodings,
arbitrary parser entry states, the full generated Web IDL machinery and
standalone IDNA conversion. Edge cases such as invalid setters and unusual
schemes can follow the runtime parser’s behavior.

[Caller checks](../../scripts/testing-library-conformance#url-records) · [Node and Bun benchmarks](bench/results)
