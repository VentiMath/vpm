# vtesting-library-dom

DOM Testing Library APIs used by the VentiMath test suite through
@testing-library/react 16.3.2. The reference versions are
@testing-library/dom 10.4.1 and 10.4.2.

```js
import { screen, within, fireEvent } from "vtesting-library-dom"

const form = screen.getByRole("form", { name: "Registration" })
fireEvent.change(within(form).getByLabelText("Team"), {
  target: { value: "Purple" }
})
await within(form).findByRole("button", { name: "Save" })
```

The eight query families cover role, label, text, placeholder, displayed
value, test ID, title and alternative text. Each has get, query and find
forms for single and multiple results. Bound queries use their own root.
Role queries use [varia-query](../varia-query) for element semantics
and [vdom-accessibility-api](../vdom-accessibility-api) for accessible
names, descriptions and visibility. Style caches last for one query.

Events use the target window and the form control’s native value setter.
The React adapter supplies event and async wrappers. Async queries listen
for changes and retry on a timer, with at most one pending callback.
The package supplies its own TypeScript declarations.

This scope covers real timers and the event methods in the declarations.
It excludes fake timer control, query suggestions, user-event, playground
links, custom query builders and the full upstream event catalog. Failure
messages and DOM printing use compact markup. The implementation does
not aim for identical diagnostic formatting or complete ARIA validation.

[Caller checks](../../scripts/testing-library-conformance#react-test-queries) · [Node and Bun benchmarks](bench/results)
