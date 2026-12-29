# vbabel-traverse

Visit JavaScript, JSX and TypeScript syntax trees, inspect lexical bindings and edit nodes from a Babel plugin. The reference is @babel/traverse 8.1.8. This implementation uses VPM's node operations and built-in global names.

```js
import traverse from "vbabel-traverse";

traverse(file, {
  CallExpression(path) {
    const fn = path.getFunctionParent();
    if (fn && path.get("callee").isIdentifier({ name: "useState" })) {
      fn.setData("hasState", true);
    }
  },
});
```

## Scope

The application path is React Fast Refresh through Babel Core. Visitors support aliases, grouped names, enter and exit, stateful merging, nested traversal, skip and stop. Scope analysis indexes declarations before resolving references. Binding references and visitor callbacks share paths, including JSX component uses. Plugins can promote arrow bodies, allocate temporary variables, replace expressions and insert statements.

Call `scope.crawl()` to rebuild the binding index after editing declarations directly. Structural edits should use path methods. Use separate nodes for distinct positions in a tree. This package covers the plugin operations exercised by the fixtures. It omits Babel's evaluator, type inference, arbitrary expression-to-statement lowering, complete rename semantics for exported bindings and general Flow and proposal support.

[Checks](../../scripts/babel-language-conformance#traverse) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
