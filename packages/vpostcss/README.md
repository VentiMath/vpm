# vpostcss

CSS processing for Vite 8.4.6 against PostCSS 8.5.35. Both the production
build and the development server use this adapter for asset URLs.

```js
import postcss from "vpostcss"

const assets = {
  postcssPlugin: "icons",
  Once(root) {
    root.walkDecls("mask", declaration => {
      if (declaration.value === "url(icon.svg)") {
        declaration.value = "url(/assets/icon.svg)"
      }
    })
  }
}
const result = await postcss([assets]).process("a { mask: url(icon.svg) }", {
  from: "src/view.css",
  to: "dist/view.css",
  map: { inline: false, annotation: false }
})
console.log(result.css)
```

The parser keeps the original spelling and location of each declaration.
When Vite expands a nested import, its URL rewriter can resolve assets
relative to the sheet that supplied them. The processor runs asynchronous
import hooks in sequence, then visits nodes and runs exit hooks. Vite
supplies the import and URL plugins. Optional source maps use the in-house
[vsource-map-js](../vsource-map-js) implementation.

## Scope

The public entry includes parsing, CSS node factories, mutation, traversal,
synchronous and asynchronous processing, warnings and flat source maps.
Use `await` for asynchronous plugins. Inserting or removing a node during a
walk does not schedule another pass. Visitors run once over a snapshot of
each container. This differs from plugins that depend on PostCSS revisiting
edited nodes. Custom parsers and stringifiers are rejected. Nesting is
limited to 512 rule blocks. CSS Modules, alternate syntaxes, arbitrary
third-party plugin compatibility, source map discovery in comments and the
PostCSS internal subpaths are outside the verified scope.

[Caller checks](../../scripts/postcss-conformance) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
