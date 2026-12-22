# vpretty-format

Format values and DOM trees in test diagnostics. VentiMath uses Testing
Library's `prettyDOM` when Bun inspects a DOM node. That keeps failure
messages focused on the markup and avoids walking the surrounding jsdom
window.

```js
import { format, plugins } from "vpretty-format";

format(document.body, {
  plugins: [plugins.DOMElement, plugins.DOMCollection],
  highlight: false,
  maxDepth: 4,
});
```

## Supported scope

- Default and named `format`, `DEFAULT_OPTIONS`, the serializer callback
  interface and the legacy `print` callback. Testing Library supplies its
  own element filter. The package respects its plugin order and passes the
  configured printer, colors, depth, indentation and ancestry to each plugin.
- DOM elements, text, comments, fragments, attributes, datasets, HTML
  collections and node lists across documents.
- Scalars, arrays, typed arrays, objects, dates, errors, regular expressions,
  maps and sets. Depth and width controls, compact layout, key comparison,
  `toJSON`, circular references and theme overrides.
- The only runtime dependency is [vansi-styles](../vansi-styles).

The comparisons cover pretty-format 30.5.1 and the 27.5.1 API consumed by
Testing Library DOM 10.4.1. Width limits for lists and iterators follow the
newer API. React snapshots, Immutable values, ANSI conversion, asymmetric
matchers and the rest of Jest's plugin set are outside this package's scope.
Formatted text is diagnostic output. Use a text sink when displaying it.

See [caller checks](../../scripts/testing-library-conformance#dom-diagnostics)
and [isolated measurements](bench/results).
