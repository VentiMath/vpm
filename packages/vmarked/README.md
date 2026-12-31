# vmarked

Synchronous Markdown for **trusted documentation**. This package implements
the Marked 4.3.0 hooks used by the documentation reader, including a replaceable
lexer method, heading renderer and synchronous syntax highlighter. It ships
its own types and has no runtime dependencies.

```js
import { marked } from "vmarked";

const renderer = new marked.Renderer();
renderer.heading = (html, n) => `<h${n}>${html}</h${n}>`;
const html = marked("## Setup\n\nUse **Save**.", { renderer });
```

Prefer per-call options for independent readers. The legacy `marked.setOptions`
and prototype overrides are shared across the module. Block parsing queues
inline work so links can refer to later definitions. Tables, task lists, nested
lists, quotes, headings, breaks, fenced and indented code, links, images,
inline code and emphasis are covered by the [caller checks](../../scripts/markdown-conformance).
The lexer bounds block and inline nesting to 64 levels.

Raw HTML, URLs, renderer output and highlighted code can reach the result.
Only use trusted sources and trusted hooks. The renderer provides no HTML
sanitization. It rejects requests for sanitization, asynchronous parsing,
pedantic mode or smart punctuation. This is a documentation subset, with
no general extension API, full token ABI, email mangling, exhaustive delimiter
rules or compatibility claim for modern Marked 18.x.

## Application use

No active page imports the documentation reader. Removing that unused
component, `marked` and `@types/marked` in a disposable checkout preserved
all 494 production files. If the reader is kept, import `marked` from
`vmarked` and drop `@types/marked`. The [browser comparison](../../scripts/markdown-conformance#application-trial)
covers both the original highlighting hooks and the VPM alternative.

The [measurements](bench/results) time synthetic render calls with the reader's
hooks. The current app does no such work on page load.
