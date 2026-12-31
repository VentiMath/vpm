# vkeycode

A zero-dependency shortcut lookup for VentiMath's Messenger panel, tested
against keycode 2.2.1. Install and import it as `vkeycode`.

```js
import keycode from 'vkeycode';

function onKeyDown(event) {
  if (keycode(event) === 'esc') closeChatPanel();
}
```

A name returns a number, a number returns its canonical name, and a keyboard
event returns the name for its first nonzero `which`, `keyCode` or `charCode`.
`isEventKey(event, expected)` accepts a number or a registered spelling.
The single-character fallback for string lookup returns a UTF-16 code unit.

When legacy fields are empty, the event's `key` can supply a known name,
including Escape, arrows and page keys. Escape during text composition is
ignored. An unknown nonzero code still takes precedence. Numeric event fields
must be numbers. This API does not infer physical layout or scan codes.

The reverse tables `names` and `title` are the same read-only dictionary.
`codes` and `code` share a name dictionary, with alternate spellings also
available in `aliases`. Inherited names like `constructor` cannot become keys.

## Verification

Run `npm --prefix scripts/keycode-conformance ci --ignore-scripts`, then
`node scripts/keycode-conformance/check.cjs` and `bun scripts/keycode-conformance/check.cjs`.
The checks compare every dictionary entry and 130,048 event predicates per
runtime. Tests in `test/` cover the additional event behavior. The
[isolated benchmarks](bench/results/README.md) measure lookup and matching,
excluding the browser's event dispatch and React work.

[Messenger integration checks](../../scripts/keycode-conformance) cover the
packed import, listener lifecycle and the two Escape behaviors in Chrome.
