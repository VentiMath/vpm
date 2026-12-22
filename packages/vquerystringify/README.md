# vquerystringify

Flat query parsing and formatting for url-parse. The MSW demo handlers use a bundled tough-cookie build whose URL parser depends on querystringify.

The parse and stringify functions support form-style plus signs, first values for duplicate keys, optional prefixes and flat fields. The query input is the query portion of a URL. Nested objects and array notation are not interpreted.

```js
const {parse, stringify} = require("vquerystringify")
stringify(parse("?q=number+theory&day=2"), true)
```

Each field is decoded independently so malformed percent escapes leave neighboring values intact. Object prototype names are ignored during parsing, and serialization only reads enumerable own properties.

See the [querystringify 2.2.0 comparison](../../scripts/testing-library-conformance#querystringify), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
