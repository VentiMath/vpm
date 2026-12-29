# vjscodeshift

In-process source migrations for Astryx CLI 0.1.2, targeting jscodeshift 17.3.0. Uses [vrecast](../vrecast) for source edits and [vast-types](../vast-types) for syntax trees.

```js
const j = require("vjscodeshift").withParser("tsx");
const file = j("const button = <Button density='compact' />;");
file.find(j.JSXAttribute, { name: { name: "density" } }).forEach(path => {
  path.node.name.name = "size";
});
console.log(file.toSource()); // const button = <Button size='compact' />;
```

The built-in `tsx`, `ts` and `babel` modes use the host's `@babel/parser` 7.29.0 peer. Install the parser for those modes. A custom parser with source offsets can be supplied instead. The Babel mode returns ESTree-style literal nodes. Astryx selects TSX for both .ts and .tsx files.

The supported surface includes syntax builders, named node tests, partial-object searches, filtering, indexed selection, path replacements, removal, insertion and printing. The test helper at `vjscodeshift/dist/testUtils.js` supports `applyTransform`. The command-line runner, workers, filesystem scanning, Flow parser, plugin registration and general collection extensions are outside this package's scope.

[Astryx comparisons](../../scripts/pirates-conformance#jscodeshift) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
