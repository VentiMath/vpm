# vprismjs

Manual syntax highlighting for code blocks, settings and role examples. The
compatibility target is Prism 1.30.0. No runtime dependencies.

~~~js
import * as Prism from "vprismjs"

Prism.highlightElement(element)
const html = Prism.highlight(source, Prism.languages.json, "json")
~~~

Give the element or an ancestor a class such as `language-json`. The DOM
path builds spans and text nodes in the element's own document. Repeating the
call after an edit uses the current text. Unknown languages remain plain text.
Existing token styles still apply. For the documentation reader, the separate
`vprismjs/themes` entry exports light and dark CSS strings. These small palettes
are independently designed. Importing this entry does not write to the document.

## VentiMath integration

Use the following imports for the reader. Keep the existing style element and
assign the selected string to its `textContent` when the theme changes.

~~~ts
import prism, { type Grammar } from "vprismjs"
import { lightTheme, darkTheme } from "vprismjs/themes"

function render(source: string, language: string) {
  const grammar: Grammar = prism.languages[language] ?? prism.languages.plain
  return prism.highlight(source, grammar, language)
}
~~~

Remove `prismjs` and `@types/prismjs` together. Replace the two legacy CSS
imports with the theme entry and remove the ambient CSS declarations.
In FuseHighlight keep the namespace import under the new name and remove
the side-effect language list. Use the registry's grammar objects directly.
A dynamically selected language can be missing. A grammar constructed by
hand is rejected by the types and at runtime.

JavaScript, TypeScript, JSX, TSX, JSON, markup, CSS, diff and Bash ship
together. Bash and TSX work even if the old list
omitted them. Unsupported language packs, plugins, workers, global scanning
and custom regular-expression grammars are outside this API. Completion
callbacks run synchronously even with the optional async flag.

The scanner preserves source text, including incomplete examples. It uses
a depth limit of 48 for nested expressions, leaving deeper text plain.
Token boundaries can differ for nested JSX, JavaScript regular expressions,
generic type arguments, shell expansions and mixed-language markup.

[Compatibility checks](../../scripts/reader-conformance/) ·
[Highlighting benchmarks](bench/results/)
