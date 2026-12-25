# vinquirer-ansi

Build cursor movements and clear wrapped lines in a terminal prompt. This
dependency-free package targets `@inquirer/ansi` 1.0.2 as used by Inquirer
10.3.2 in the MSW 2.7.5 setup CLI. Every export produces a string. The caller
owns terminal I/O.

```js
import { cursorTo, eraseLines, cursorShow } from "vinquirer-ansi";

const redraw = eraseLines(2) + "Save? " + cursorTo(6) + cursorShow;
```

`cursorUp()` and `cursorDown()` move one row by default. Nonpositive integer
counts produce no movement. `cursorLeft` returns to column zero. `cursorTo(x)`
stays on the current row and `cursorTo(x, y)` takes zero-based coordinates.
`cursorHide` and `cursorShow` control visibility.

`eraseLines(n)` clears the current row and the preceding `n - 1` rows,
ending in the first column of the top row. Nonpositive counts do nothing.
The 16 most common short lengths have reusable sequences.

Counts must be safe integers. Positions must also be nonnegative and safe
after conversion to one-based coordinates. Invalid inputs and clear requests
above one million rows throw `RangeError` before generating output. This
deliberately excludes coercion and fractional control parameters.

[Prompt checks](../../scripts/terminal-layout-conformance#inquirer) ·
[Node and Bun benchmarks](bench/results)
