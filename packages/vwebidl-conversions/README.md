# vwebidl-conversions

Convert JavaScript arguments at Web API boundaries. jsdom uses the same
table for operations such as setting attributes, toggling checkboxes and
dispatching events. whatwg-url uses it to turn strings into Unicode scalar
values. The package has no runtime dependencies.

```js
import convert from "vwebidl-conversions";

convert.DOMString(null, { treatNullAsEmptyString: true }); // ""
convert.USVString("a\ud800b"); // "a�b"
convert.octet(259); // 3
convert.octet(259, { clamp: true }); // 255
convert.long(12, { enforceRange: true }); // 12
```

CommonJS returns the same table with `require("vwebidl-conversions")`.
It covers the 34 entries in webidl-conversions 8.0.1. Supply `context`
and `globals` (the caller's `Number`, `String` and `TypeError`) to report
conversion failures in a window's realm.

- Integers wrap by default. Clamping rounds ties to even. Range enforcement
  truncates first and rejects non-finite or out-of-range values. Constrained
  64-bit results use the safe integer range of JavaScript numbers.
- Wrapped integers use positive zero. For example, `byte(-256)` returns
  `+0`, where 8.0.1 returns `-0`. Floating conversions preserve signed zero.
- Buffer checks inspect the actual backing store, including for views from
  another realm or with shadowed properties. Detached buffers are rejected.
  Sharing and resizing require separate permissions on buffer sources.

See [caller checks](../../scripts/testing-library-conformance#web-idl-conversions)
and [Node and Bun measurements](bench/results).
