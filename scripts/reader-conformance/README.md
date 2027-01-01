# Highlighting comparisons

Install the locked controls with `npm ci --ignore-scripts` in this directory.
Run `node contract.cjs`, `bun contract.cjs` and `node browser.cjs`.
Chrome checks the inherited language, wrapper classes, focus order, text,
rendered spans and callbacks before and after changing a code block in a
separate document. Set CHROME_BIN if Chrome is outside the usual locations.

The optional `compare-checkout.cjs <checkout> <revision>` reads committed JSX
and raw example imports as text without executing them. Pass the same two
arguments to `browser.cjs` to check source preservation and updates. The checks
print aggregate counts and omit dynamic expressions.

At the recorded revision, 88 static examples across routed and unrouted
source files retained their text in Chrome, including eight Bash examples
and one TSX example. With the corresponding grammars enabled in Prism
1.30.0, 85 produced identical HTML. Three JSX examples used different
highlighting for embedded tags in component expressions. Five dynamic
uses were excluded. The settings viewer's live JSON path is covered
separately with generated settings.

## Frontend substitution

The [recorded revision](../../packages/vprismjs/PROVENANCE.json) used
Prism 1.30.0 and @types/prismjs 1.26.5. An isolated checkout switched both
the namespace import and documentation helper to the [packaged entries](../../packages/vprismjs#ventimath-integration).
The old registration list and ambient CSS declarations were removed.
The helper compiles with the site but has no active route.

A fresh Bun 1.5.0 install and a second install from the frozen lock
removed both upstream packages. Together with [vcrypto-js](../crypto-js-conformance#frontend-substitution),
the change replaced four direct entries with two and left every other
resolved version intact. The site typecheck and Vite build passed. In
Chrome, the actual FuseHighlight component rendered and updated settings
JSON. The helper switched from light to dark and back under the app's
existing stylesheet. The test checked both background and property colors.
These are opt-in VPM palettes. They do not replicate Prism's stylesheet.

## Browser measurement

After installing this fixture, run from the repository root

~~~sh
OUTPUT=packages/vprismjs/bench/results/chrome.json node packages/vprismjs/bench/browser.cjs
~~~

The [recorded samples](../../packages/vprismjs/bench/results/chrome.json)
measure setting the text and rebuilding a formatted JSON block's token DOM.
Four pairs balanced run order. Two additional pairs compared identical
upstream bundles. Each side used a fresh Chrome instance, at least 200 ms
of warmup and 12 blocks of 60 updates. Final markup matched across all
instances. Median paired time fell 11.6% with a 2% control threshold.
This measures synchronous updates only. Browser startup, React rendering
and painting are outside the timed region. The [Node and Bun comparison](../../packages/vprismjs/bench/results)
measures highlighting to HTML separately.

## Settings viewer check

Run `node settings.cjs <control-site> <candidate-site>` from this directory
with two installed copies of the same application revision. Keep the
original Prism import in the control. In the candidate, install the
vprismjs archive, change the viewer import and remove the old language
registrations and separate Prism types. Each bundle must resolve its own
package. The candidate fails the check if it still pulls in Prism.

The check renders the viewer in development and production Chrome with
network requests blocked. It compares token markup after three settings
updates, checks that HTML-like text stays literal, verifies the exact text
copied by the button and unmounts the viewer. No account or stored settings
are required.
