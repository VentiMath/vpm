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
Supply your own token CSS. The application already has a stylesheet.

JavaScript, TypeScript, JSX, TSX, JSON, markup, CSS, diff and Bash ship
together. Replace the manual Prism import and remove the side-effect language
registration list when migrating. Bash and TSX work even if the old list
omitted them. Unsupported language packs, plugins, workers, global scanning
and custom regular-expression grammars are outside this API. Completion
callbacks run synchronously even with the optional async flag.

The scanner preserves source text, including incomplete examples. It uses
a depth limit of 48 for nested expressions, leaving deeper text plain.
Token boundaries can differ for nested JSX, JavaScript regular expressions,
generic type arguments, shell expansions and mixed-language markup.

[Compatibility checks](../../scripts/reader-conformance/) ·
[Highlighting benchmarks](bench/results/)
