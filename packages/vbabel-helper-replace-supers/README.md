# vbabel-helper-replace-supers

Rewrite `super` property operations in Babel 7 class fields, private methods and ordinary method paths. This package uses the [VPM member visitor](../vbabel-helper-member-expression-to-functions), [VPM call builder](../vbabel-helper-optimise-call-expression) and the compiler's helper registry.

```js
import ReplaceSupers from "vbabel-helper-replace-supers";

new ReplaceSupers({ methodPath, file, getObjectRef, getSuperRef }).replace();
```

The caller supplies a Babel path, the current file and the home object or a callback returning it. The visitor follows lexical arrows and computed keys while skipping bodies with a different receiver. It rewrites reads, calls, assignments and updates. Direct constructor calls remain the responsibility of the class compiler.

- Tagged templates retain their derived receiver in both compiler modes. The 7.29.7 control lost it in default mode and supplied the base class in loose mode.
- For a class without `extends`, constant-super mode uses the implicit prototype directly. Asking the class visitor for a nonexistent parent can make the control generate an invalid assignment.
- The default path requires a Babel host with `superPropGet` and `superPropSet`. The `constantSuper` assumption permits direct base reads and receiver writes. Inherited accessors can behave differently under that assumption. Destructuring writes to super fields are rejected in default mode.

The named exports `environmentVisitor` and `skipAllButComputedKey` support adjacent Babel visitors. The documented scope covers the pinned class properties and private methods plugins. Decorator lowering and older Babel runtime helper protocols are outside this scope.

[Caller checks](../../scripts/babel-members-conformance#supers) · [Benchmarks](bench/results)
