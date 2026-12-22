# vdecimal-js

Decimal arithmetic for jsdom's HTML input controls. The VentiMath test
environment loads decimal.js 10.6.0 through jsdom 27.4.0. This package
covers the arithmetic used for step validation, movement and alignment.

```js
import Decimal from "vdecimal-js";

const offset = new Decimal("0.3").minus("0.1");
offset.modulo("0.1").isZero(); // true
new Decimal("0.15").toNearest("0.1", Decimal.ROUND_UP).toString(); // "0.2"
Decimal.add(125, Decimal.mul(2, 5)).toNumber(); // 135
```

CommonJS exposes the constructor directly. The ESM default and named
`Decimal` exports are the same class. Values accept decimal strings,
numbers, bigints and other instances. Instances support `add`, `minus`,
`mul`, `modulo`, `neg`, `toNearest`, `isZero`, `gt`, `lt` and conversion
to a number or string.

Integer coefficients and powers of ten keep decimal input, comparisons
and step alignment exact. Arithmetic results use 20 significant digits
with half-up rounding. `toNearest` supports the nine rounding modes and
does not apply a second precision rounding. Use strings when the original
decimal digits matter. A number has already passed through JS rounding.

Input text, bigint digits and the absolute power-of-ten scale are limited
to 4,096. This covers the range of numeric HTML inputs. General decimal
math, base-prefixed literals and mutable precision settings are outside
this package's scope. Limit substitutions to jsdom's input dependency.

See [caller checks](../../scripts/testing-library-conformance#input-arithmetic)
and [measurements](bench/results).
