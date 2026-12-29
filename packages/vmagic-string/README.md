# vmagic-string

Edit a stylesheet at its original UTF-16 offsets and map the generated CSS
back to its source. This implementation covers the literal rewrite in
`@tailwindcss/node` 4.3.5, tested against `magic-string` 1.5.4.

```js
import MagicString from "vmagic-string";

const sheet = new MagicString("@media not (hover) { .tip { display: none } }");
sheet.replaceAll("@media not (", "@media not all and (");
const css = sheet.toString();
const map = sheet.hasChanged()
  ? sheet.generateMap({ source: "original", hires: "boundary" }).toString()
  : undefined;
```

## Editing and maps

- `replace` and `replaceAll` search the original input for a nonempty literal
  string. Replacement strings support the matched text, prefix, suffix and
  escaped dollar tokens. An absent match leaves the edit list unallocated.
- `overwrite(start, end, text)` and `remove(start, end)` take nonempty,
  half-open ranges. An exact overwrite supersedes the previous edit.
  A partial overlap rejects the whole batch without changing earlier edits.
  Rendering reuses the previous result until another edit arrives.
- `generateDecodedMap` returns mapping segments. `generateMap` uses
  [vsourcemap-codec](../vsourcemap-codec) to encode version 3 maps with
  `toString()` and `toUrl()`. The default maps span starts. Use `hires: true`
  for individual positions or `"boundary"` for word boundaries and punctuation.
  Set `includeContent: true` to embed the input.

The scope excludes regular expressions, replacement callbacks, insertions,
moving ranges, bundles and named mappings. Other build tools may use those
APIs. Keep any substitution local to the verified caller.

## Evidence

The [Tailwind checks](../../scripts/build-edits-conformance#tailwind-css-edits)
cover the installed optimizer and generated maps. The
[measurements](bench/results) separate standalone edits from optimization
with source-map composition. Run `node bench/compare.cjs` or
`bun bench/compare.cjs` here after installing the workspace and fixture.
