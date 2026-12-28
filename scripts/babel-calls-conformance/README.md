# Babel class and super calls

From the workspace root run the following commands.

```sh
npm --prefix scripts/babel-plugin-utils-conformance ci --ignore-scripts
npm --prefix scripts/babel-calls-conformance ci --ignore-scripts
node scripts/babel-calls-conformance/calls.cjs
bun scripts/babel-calls-conformance/calls.cjs
```

The 480 generated comparisons cover 240 argument, receiver, target and optionality combinations against Babel helpers 7.29.7 and 7.29.17. Other checks generate and execute code to observe receiver binding, iterator behavior, argument order and skipped effects on null targets.

The class properties plugin runs with its original dependencies and then with only the call helper substituted in its private field and super visitors. The fixture counts calls from each visitor, including optional calls. Twelve comparisons check generated JavaScript, source map mappings and execution in default and loose modes.

In a local source check, 54 VentiMath files containing class declarations or expressions produced matching code and mappings in both modes. Those particular files did not reach the helper. The public examples above exercise both callers directly.

The first three [benchmarks](../../packages/vbabel-helper-optimise-call-expression/bench/results) measure call tree construction. The final one measures a complete Babel class transform with source maps. None measures application page speed.
