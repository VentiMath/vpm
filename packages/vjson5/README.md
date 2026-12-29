# vjson5

Parse JSON5 configuration text on Node and Bun. This independent implementation targets the JSON5 2.2.3 parser used by Babel Core 7.29.0. It has no runtime dependencies.

~~~js
import { parse } from "vjson5";

const options = parse("{ presets: ['example',], /* output */ compact: false }");
~~~

CommonJS consumers use `require("vjson5").parse`. The parser accepts comments, trailing commas, quoted or identifier keys, string escapes, signed numbers, hex, infinities and NaN. A reviver receives properties in post-order and can replace or delete them. The TypeScript result defaults to `unknown`. An explicit type argument does not validate a configuration.

Strict JSON can take the native parser path. The extended grammar and reviver walk containers iteratively. Names such as `__proto__` stay own data properties. Syntax errors include one-based line and column numbers. The exact wording can differ for some invalid tokens. The serializer, CLI and require-time file extension hooks are outside the Babel configuration use case.

[Caller checks](../../scripts/pirates-conformance#json5) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
