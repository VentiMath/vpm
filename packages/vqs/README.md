# vqs

Nested query strings and URL-encoded forms for Express and body-parser. Targets qs 6.17.2 with no runtime dependencies.

```js
const { parse, stringify } = require('vqs')
const data = parse('tag[]=algebra&tag[]=geometry', {
  depth: 5, strictDepth: true, parameterLimit: 100, arrayLimit: 20, throwOnLimitExceeded: true
})
stringify(data, { arrayFormat: 'brackets' })
```

The parser collects duplicates before building nested paths. It counts occupied array slots separately from holes and tracks overflow outside the result. It preserves encoded bracket assignments in values such as redirect URLs. Object inputs are copied before merges. The serializer supports RFC 3986, RFC 1738 and WHATWG escaping, UTF-8 and Latin-1, filters, custom codecs and multiple array formats.

Pass nonnegative safe integers or `Infinity` for numeric limits. Invalid configuration throws a `TypeError` before input is read. Parsing also accepts `depth: false` for flat keys. Large parameter limits do not wrap through the 32-bit split limit. For untrusted forms, set finite limits and bound the body size at the reader.

[Options](index.d.ts) · [Test record](test/verification.json) · [Measurements](bench/README.md) · [Source and licensing](PROVENANCE.json)
