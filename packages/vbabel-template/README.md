# vbabel-template

Create syntax trees for Babel helper injection and source transforms. Targets @babel/template 7.28.6 with the app's 7.29.7 template calls checked separately.

```js
const template = require("vbabel-template").default;
const t = require("vbabel-types");
const build = template.statement("const %%name%% = %%value%%;");
const result = build({ name: "title", value: t.stringLiteral("Notes") });
```

The default entry uses the host's `@babel/parser` 7.29 peer. Install that peer for ordinary Babel calls, or pass a compatible parser to `createTemplate(parser)`. The package uses [vbabel-types](../vbabel-types) for syntax trees and [vbabel-code-frame](../vbabel-code-frame) for parser diagnostics.

Use `statement`, `statements`, `expression`, `program` or the default smart formatter. String templates return reusable builders. Tags accept syntax nodes directly. Use `.ast` for immediate output without interpreting ordinary uppercase names as variables. Builders retain a parsed template and a list of substitution locations. Each build gets a fresh tree. A supplied node can appear directly in the result, so clone your input if you intend to mutate it elsewhere.

The verified scope covers the application's helpers, tagged expressions, parameter and statement lists, string slots, legacy name filters, explicit placeholders, JSX and TypeScript parser options. Parser extensions outside the tested grammar, private Babel APIs and exact diagnostic wording are outside the compatibility claim.

[Caller tests](../../scripts/babel-types-conformance#template) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
