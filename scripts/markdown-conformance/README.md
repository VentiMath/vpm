# Documentation reader comparisons

Run `npm ci --prefix scripts/markdown-conformance --ignore-scripts`, then
run `scripts/markdown-conformance/render.cjs` with Node and Bun.
The control pins Marked 4.3.0 and Prism 1.30.0. The public fixture models the
reader's normalization, two-pass lexer, heading links and language dispatch
using synthetic text and anchor markup.

For each highlighter the check compares both renderers on 183 inputs,
including exact HTML and propagated errors. With the reader's original
Prism registrations, three samples without a language fall through to an
unregistered TSX grammar. Both renderers report that error. Register the TSX
grammar explicitly or use [vprismjs](../../packages/vprismjs) for this case.
Both renderers return identical HTML for all 183 samples with vprismjs.

The [benchmark](../../packages/vmarked/bench/results) uses the same pinned
Prism on both sides and checks precomputed HTML digests outside timing.
