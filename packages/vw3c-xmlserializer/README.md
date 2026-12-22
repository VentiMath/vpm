# vw3c-xmlserializer

Serialize DOM nodes as XML. The default export is also the CommonJS
callable expected by jsdom 27.4.0. The implementation depends on
[vxmlchars](../vxmlchars) for XML character and name rules.

```js
import serialize from "vw3c-xmlserializer";

const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.setAttribute("aria-label", "a < b");
serialize(svg, { requireWellFormed: true });
// <svg xmlns="http://www.w3.org/2000/svg" aria-label="a &lt; b"/>
```

The target is the w3c-xmlserializer 5.0.0 interface used for XML
documents, fragments, SVG, MathML and XHTML in jsdom. An iterative
walk keeps one frame per open ancestor. Sibling elements have independent
namespace scopes. Template content and empty HTML elements follow their
HTML serialization rules within XML.

The default mode is permissive. Set `requireWellFormed` to check names,
characters, reserved namespace declarations, comments and processing
instructions. This API expects a DOM tree and does not sanitize markup.

## Compatibility details

- Generated prefixes skip existing bindings. A document with an existing
  `xmlns:ns1` and an attribute in a second namespace retains both bindings.
  The 5.0.0 control emits a duplicate declaration in this case.
- Strict mode rejects illegal XML characters in attributes, including NUL.
  The control accepts that case. Invalid input can have different error text.
- System identifiers containing a double quote use single quotes when
  possible. A redundant plain HTML `xmlns` attribute does not duplicate
  the default declaration generated for that element.

See the [DOM Parsing specification](https://www.w3.org/TR/DOM-Parsing/#xml-serialization),
[caller checks](../../scripts/testing-library-conformance#xml-serialization)
and [VLX measurements](bench/results).
