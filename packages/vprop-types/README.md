# vprop-types

Runtime property checks for React libraries. The comparison target is
prop-types 15.8.1. The package has no dependencies.

~~~js
import p from "vprop-types"

const schema = {
  type: p.oneOf(["line", "bar"]).isRequired,
  height: p.oneOfType([p.number, p.string]),
  rows: p.arrayOf(p.shape({ id: p.string.isRequired })),
}
p.checkPropTypes(schema, { type: "line", height: 300 }, "prop", "Trend")
~~~

React 19 ignores function component propTypes declarations. Call
`checkPropTypes` explicitly to validate in development. Component libraries
can still build declarations, wrap validators and reset the warning cache.
Direct calls to built-in validators throw. Production builds with
`process.env.NODE_ENV` set to `"production"` retain the declaration API
and skip validation.

The element and node validators recognize React 19 elements as well as
legacy ones. The node validator also accepts bigint children and rejects
cyclic collections. Shape validation inspects own schema keys. Error
messages for malformed schemas and extra keys can differ from upstream.
The package does not provide the old internal factory modules.

[Compatibility checks](../../scripts/prop-types-conformance/) ·
[Measurements](bench/results/)
