# vtesting-library-jest-dom

DOM assertions for VentiMath's Bun test preload. The package registers with
`globalThis.expect` when a preload supplies it. Otherwise it uses Bun's built-in
`expect` on Bun. TypeScript declarations cover both Bun and Jest.

```ts
// In the preload, after installing jsdom
await import("vtesting-library-jest-dom");
```

```ts
expect(link).toHaveAttribute("href", "/apps/contests/usamo/winners/1997");
expect(link).not.toHaveAttribute("title");
```

For explicit registration, import the matchers without changing any globals.

```js
import * as matchers from "vtesting-library-jest-dom/matchers";
expect.extend(matchers);
```

## Supported matchers

| Matcher | Behavior |
| --- | --- |
| `toHaveAttribute` | Reads the literal attribute once. Omitting the value tests presence, including an empty string. Supplied values use the runner's equality check. |
| `toHaveTextContent` | Matches text or a regular expression. Whitespace is normalized by default. |
| `toHaveClass` | Checks individual tokens, regular expressions or an exact set of literal names. |
| `toBeInTheDocument` | Checks the composed root, including shadow descendants. |
| `toBeEmptyDOMElement` | Ignores comments and counts whitespace as content. |
| `toContainElement` | Uses DOM containment. |
| `toHaveFocus` | Checks the element's own document. |
| `toHaveFormValues` | Checks named inputs, radio and checkbox groups, numbers and select fields through the form's controls. |

The eight matchers above are the entire surface. VentiMath currently uses
`toHaveAttribute` for contest links. Other Jest DOM matchers and runner-specific
subpaths are outside this package's scope.

When a link differs, the diagnostic shows the expected and received values.
It distinguishes a missing attribute from an empty one. Formatting runs only
when requested and calls the Bun formatter through its owner. This avoids
the `ExpectMatcherUtils` receiver error observed with Jest DOM 6.9.1.

See [caller checks and the Bun reproduction](../../scripts/testing-library-conformance#dom-assertions)
and [isolated measurements](bench/results).
