# vexodus-bytes

Encoding entry points used by jsdom 27.4 and html-encoding-sniffer.
`vexodus-bytes/encoding.js` and `vexodus-bytes/encoding-lite.js` share the
same implementation. Both expose `TextEncoder`, `TextDecoder`, `labelToName`,
`normalizeEncoding`, `getBOMEncoding` and `legacyHookDecode`.

```js
const { legacyHookDecode } = require("vexodus-bytes/encoding.js")
legacyHookDecode(Uint8Array.of(0x80), "latin1") // "€"
```

A UTF-8 or UTF-16 byte-order mark overrides the declared encoding. Detection
respects the bounds of typed arrays and DataViews. A second mark remains
part of the text. Completed decodes share a bounded set of native decoders.
Streaming readers have independent pending bytes and options.

The label table is generated from the [WHATWG Encoding Standard](https://encoding.spec.whatwg.org/encodings.json).
To verify it, download the JSON and run
`node packages/vexodus-bytes/tools/labels.cjs <path-to-json>` from the workspace.
Use `--write` to regenerate the table. See the [data license](WHATWG-LICENSE.txt).

## Scope

The contract covers the UTF encodings, legacy punctuation, label and BOM
handling, and valid samples in several additional encodings. Codecs use the
runtime’s Encoding API. On Node 24, a byte sequence counting from 0 through
255 decodes differently from the full npm library for Big5, EUC-JP,
Shift_JIS and EUC-KR. Arbitrary legacy multibyte recovery, general byte
utilities and the stream-transform classes are outside the verified scope.

[Caller checks](../../scripts/testing-library-conformance#byte-decoding) · [Node and Bun benchmarks](bench/results)
