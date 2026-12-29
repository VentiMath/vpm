# vbabel-parser

An independently written JavaScript and TypeScript parser for source analysis. Its reference is the Babel 8.1.9 node format. The runtime has no dependencies.

```js
import { parse } from "vbabel-parser";

const file = parse("const ref = db.collection('examples').doc(id)", {
  sourceType: "module",
  plugins: ["typescript", "jsx"],
});
const [declaration] = file.program.body;
```

## Scope

The two application readers extract document references, write payloads and CLI requests. They need nested scopes, declarations, destructuring, member calls, optional chains, object literals, conditional paths and template interpolations. `parse` returns a File with one-based lines and zero-based UTF-16 columns and offsets. `parseExpression` reads a single expression. Babel Core can re-export the common token labels in `tokTypes`. Comments are collected on the File. Set `ranges` to include offset pairs.

A generic arrow such as `<T>(x: T): T => x` remains a function when TypeScript and JSX are both enabled. The two plugins together in the reference parser reject this form. JSX expressions remain traversable. Annotations, assertions and parameter properties stay distinct from executable calls. The parser exposes labeled statements, nested generic arguments and named interface properties for codemods. Declaration parameters, unsupported structural members and some compound types retain their spelling in `extra.raw` and remain opaque. Dynamic imports are `ImportExpression` by default. Use `createImportExpressions: false` for codemods expecting a call with an `Import` callee.

Class members support optional and definite field markers, contextual `override` and `implements` clauses. The reader recognizes overload declarations, typed callback predicates, ambient modules and TypeScript export assignments. Ambient module bodies remain opaque. A tagged template with a malformed Unicode escape preserves its raw text with a null cooked value. The same escape in an ordinary template is an error.

This is a source reader for the documented grammar. It does not implement full ECMAScript validation, Babel's plugin ecosystem, comment attachment, Flow, decorators, token streams, recovery, early error checks or a complete TypeScript type tree. Directives remain string expression statements. Use it on project sources, never as a validator for untrusted programs.

[Checks](../../scripts/babel-language-conformance#parser) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
