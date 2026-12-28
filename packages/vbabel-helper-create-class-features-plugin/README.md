# vbabel-helper-create-class-features-plugin

Shared Babel 7 class transformation for the class properties, private methods and TypeScript plugins used by jscodeshift. The host supplies parser, traversal, node builders and runtime helpers. All four package dependencies are VPM implementations.

The factory coordinates the plugins per file and visits each class once. Instance initializers run after a derived constructor's `super()` call and before TypeScript parameter assignments. Constructor bindings that would capture names used by initializers are renamed. Static initializers preserve the class receiver. Private operations use the [member visitor](../vbabel-helper-member-expression-to-functions) and [super rewriter](../vbabel-helper-replace-supers).

## Behavior and limits

Computed keys are converted to property keys during class definition. Field expressions observe an undefined `new.target`. A field called `__proto__` becomes an own property even in loose mode. The [caller tests](../../scripts/babel-members-conformance#features) reproduce the differences from Babel 7.29.7.

The public entry exports `createClassFeaturePlugin`, `FEATURES`, `enableFeature`, `injectInitialization` and `buildCheckInRHS`. The supported feature flags are fields and private methods. The decorator factory and its named-evaluation visitor, private accessors, symbol-backed fields, static block lowering and preset-env priority negotiation are outside this scope. Use the TypeScript transform before the class transforms. Loose mode allows assignment semantics for ordinary public fields. As with the control, anonymous field functions can lose their inferred names.

[Measurements](bench/results) time small compiler workloads with source maps.
