# vdom-accessibility-api

DOM queries for the controls VentiMath exercises through Testing Library.
This independent implementation targets the six public helpers in
`dom-accessibility-api` 0.7.1. The site tests currently load 0.5.16 through
Testing Library DOM and 0.6.3 through Jest DOM.

```js
import {
  computeAccessibleName,
  computeAccessibleDescription,
  getRole,
} from "vdom-accessibility-api";

const button = document.querySelector("button");
const control = {
  role: getRole(button),
  name: computeAccessibleName(button),
  help: computeAccessibleDescription(button),
};
```

## Supported behavior

- Names from labels, ID references, control text, embedded values, image
  alternatives, SVG titles, legends and table captions. ID references stay
  in their document or shadow root. Each query reads current DOM state.
- Descriptions from `aria-describedby`, then `aria-description` and `title`.
  This includes the newer description fallback missing from 0.5.16.
- Explicit roles and implicit roles for common HTML controls. `isDisabled`
  checks direct native and ARIA state. `isSubtreeInaccessible` checks an
  element's exclusion of its subtree. `isInaccessible` additionally checks
  inherited visibility and ancestor exclusions.
- In a browser, opt into quoted CSS generated text with
  `computedStyleSupportsPseudoElements: true`. Leave it off in jsdom.
  `hidden: true` includes hidden content, including decorative icons.

A visible label omits hidden descendants. If a name or description points
directly at a hidden label, its nested text is included too. All three
comparison versions drop a separately hidden descendant in that case.
The [computation steps](https://www.w3.org/TR/accname-1.2/#computation-steps)
distinguish those two paths.

## Scope

Built for frontend tests. A DOM is supplied by the caller and the package
has no runtime dependencies. There is no full HTML, SVG or MathML mapping,
CSS counter evaluation, complete shadow tree traversal or screen reader
integration. Direct disabled checks do not model ancestor fieldset rules.
The [comparison suite](../../scripts/dom-accessibility-api-conformance)
lists the browser and jsdom checks, [measurements](bench/results/README.md)
and intentional differences. See [provenance](PROVENANCE.json).
