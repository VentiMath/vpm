# vbabel-plugin-transform-private-methods

Babel 7 plugin for instance and static private methods, targeting `@babel/plugin-transform-private-methods` 7.29.7 in jscodeshift. It shares the [class feature helper](../vbabel-helper-create-class-features-plugin) with the [field transform](../vbabel-plugin-transform-class-properties). Use the same loose setting for both.

```js
import { transformSync } from "@babel/core";
import fields from "vbabel-plugin-transform-class-properties";
import methods from "vbabel-plugin-transform-private-methods";

const result = transformSync("class Row { value = this.#read(); #read() { return 3 } }", {
  plugins: [fields, methods],
});
```

Method storage is initialized before fields. A detached method keeps its private name and strict receiver and cannot be used as a constructor. Assigning to a private method evaluates the receiver and right side before throwing, including for an unbranded receiver in loose mode. The [caller checks](../../scripts/babel-members-conformance#methods) compare these behaviors with native JavaScript and Babel.

The target is the CLI plugin chain. No private method declarations appeared in the application source sample. Private accessors, decorators and static blocks remain outside the supported scope. Loose mode uses property storage, which is observable through reflection.

[Compiler benchmarks](bench/results)
