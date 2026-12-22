# vxmlchars

XML character classes for the three entry points that saxes 6.0.0
loads when jsdom parses XML or SVG. Each supports CommonJS and ESM.

```js
import { isNameStartChar, NAME_RE } from "vxmlchars/xml/1.0/ed5";
import { isCharAndNotRestricted } from "vxmlchars/xml/1.1/ed2";
import { NC_NAME_RE } from "vxmlchars/xmlns/1.0/ed3";

isNameStartChar(0x3c0); // true
NAME_RE.test("xlink:href"); // true
NC_NAME_RE.test("xlink:href"); // false
isCharAndNotRestricted(1); // false
```

Pass numeric Unicode code points to the predicates. Fractional values
and non-numbers return false. Regular expressions match whole strings.
The exported class strings work inside Unicode-mode character classes.
The root groups the three grammars as `XML_1_0.ED5`, `XML_1_1.ED2` and
`XMLNS_1_0.ED3`. The deprecated XML 1.0 fourth edition is outside scope.

The 64 KiB lookup table and name expressions use shared ranges from
[XML 1.0](https://www.w3.org/TR/xml/#NT-NameStartChar),
[XML 1.1](https://www.w3.org/TR/xml11/#charsets) and
[Namespaces in XML](https://www.w3.org/TR/xml-names/#NT-NCName).
See [parser checks](../../scripts/testing-library-conformance#xml-characters)
and [measurements](bench/results).
