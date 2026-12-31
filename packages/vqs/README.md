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

## Browser settings

Use the default import from `vqs` in both the settings dialog and reader.
The dialog includes `strictNullHandling` in the data it shares, so the link
contains a second field. Moving that flag to the options would change the URL.

```ts
import qs from 'vqs'

const link = qs.stringify({
  defaultSettings: JSON.stringify(settings),
  strictNullHandling: true
})
const { defaultSettings } = qs.parse('?' + link, { ignoreQueryPrefix: true })
if (typeof defaultSettings === 'string') {
  // Parse and validate this value before using settings from an external URL.
}
```

The string guard excludes repeated and nested fields. Ordinary nested objects
and arrays serialize in browsers without installing a Node Buffer polyfill.
Node Buffer values still encode as scalar text.

The archive contains its own types. Both direct `qs` and `@types/qs` pins
can leave the site. Firebase Functions still installs upstream Express and
its declarations where that SDK is needed. See the [frontend checks](../../scripts/qs-conformance/)
and [settings measurements](bench/settings/README.md).
