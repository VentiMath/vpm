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
