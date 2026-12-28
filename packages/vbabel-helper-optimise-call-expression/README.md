# vbabel-helper-optimise-call-expression

A dependency-free Babel 7 helper for the class field and super property transforms used in jscodeshift tooling. It builds a new call tree from a target function, its receiver, an argument list and an optional flag.

```js
import optimise from "vbabel-helper-optimise-call-expression";

const fn = { type: "Identifier", name: "read" };
const receiver = { type: "ThisExpression" };
const call = optimise(fn, receiver, [], true);
// The generated expression is read?.call(this).
```

A single spread of the identifier `arguments` uses `apply`. Other spreads keep their iteration semantics through `call`. Optional access checks the target before evaluating the receiver or arguments. Input nodes remain in order and are shared with the output. The helper allocates a fresh member, method name and argument list for every call.

As in the Babel callers, the input must be a valid Babel expression tree. The helper checks missing nodes and list shape only. It assumes ordinary function methods and the usual meaning of the identifier `arguments`. Shadowed call methods or a custom iterator on the arguments object can change the result.

See [caller checks](../../scripts/babel-calls-conformance) and [isolated measurements](bench/results).
