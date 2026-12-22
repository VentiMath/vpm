# vis-potential-custom-element-name

Check the syntax of a potential custom element name. Compatible with
is-potential-custom-element-name 1.0.1 as used by jsdom 27.4.0.

```js
import potential from "vis-potential-custom-element-name";

potential("math-preview"); // true
potential("span"); // false
potential("annotation-xml"); // true
```

The function checks the [PotentialCustomElementName production](https://www.w3.org/TR/2016/WD-custom-elements-20161013/#prod-potentialcustomelementname).
The first character must be an ASCII lowercase letter. A hyphen must
occur later. A single pass records the hyphen and checks each character.
A fixed lookup table handles ordinary ASCII tags. Supplementary characters
are read as whole code points.

The registry still decides whether registration is legal. For example,
`annotation-xml` satisfies the grammar but is reserved. jsdom handles
reserved names before calling this function.

See [registry and site checks](../../scripts/testing-library-conformance#custom-element-names)
and [measurements](bench/results).

In isolated measurements the check on ordinary HTML tags took 41% less
time on Node and 75% less on Bun. Longer Unicode names on Node varied
between runs. The full jsdom element creation measurements showed no
consistent change on either runtime.
