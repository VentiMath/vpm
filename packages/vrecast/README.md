# vrecast

Parse and print JavaScript and TSX for Astryx's in-process codemods. Targets Recast 0.23.12 with [vast-types](../vast-types) as the only runtime dependency.

```js
const { parse, print, visit } = require("vrecast");
const parser = require("@babel/parser");
const file = parse("const value = input;", { parser });
visit(file, {
  visitIdentifier(path) {
    if (path.node.name === "input") path.node.name = "source";
    return false;
  },
});
console.log(print(file).code); // const value = source;
```

Supply a parser returning a File or Program with numeric source offsets. The TSX and Babel parsers used by the caller supply these directly. Printing uses the original text and records edits in source coordinates, avoiding a second tokenizer and any Esprima dependency. Unchanged files retain comments, line endings and formatting. A directive followed by an import insertion keeps its original semicolon.

The supported operations include JSX attribute and child changes, literal and identifier edits, imports, and object properties. New strings honor the single or double quote setting. New nodes outside the supported printer set throw. General pretty printing, arbitrary syntax construction, source maps and parser selection are outside this package's scope.

[Astryx comparisons](../../scripts/pirates-conformance#recast) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
