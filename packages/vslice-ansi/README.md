# vslice-ansi

Cut a styled string by visible terminal columns. This independent implementation
targets `slice-ansi` 10.0.1 and keeps the callable CommonJS shape used by Ionic.

```js
import sliceAnsi from 'vslice-ansi';
sliceAnsi('iOS 東京 sync', 4, 8); // '東京'
sliceAnsi('a界b', 2, 4); // 'b'
```

The start is inclusive and the optional end is exclusive. Only complete
graphemes fit. Tabs, line breaks and other text controls occupy zero columns.
The scanner separates terminal commands before measuring with `vstring-width`.
This keeps combining marks with their base even across style changes. A cut
restores active SGR attributes and OSC 8 links, preserving the link target and
its terminator. An SGR reset leaves the link intact.

The application caller, `@ionic/utils-terminal` 2.3.5, uses 4.0.0 to cut padding
for Capacitor's terminal tables. The [caller checks](../../scripts/terminal-layout-conformance)
compare the unchanged formatter with both implementations. Version 4 can
return only the base of a decomposed letter or part of a joined emoji. The
current contract keeps those clusters intact.

This is a text slicer. It does not emulate cursor movement or replay arbitrary
terminal state. Unrecognized styling may be lost at a cut. Equivalent SGR
sequences can be regrouped. Malformed terminal strings have no compatibility
guarantee. See the [Node and Bun measurements](bench/results) against 4.0.0
for Ionic padding and 10.0.1 for styled or Unicode slices.
