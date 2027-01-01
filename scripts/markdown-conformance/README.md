# Documentation reader comparisons

Run `npm ci --prefix scripts/markdown-conformance --ignore-scripts`, then
run `scripts/markdown-conformance/render.cjs` with Node and Bun.
The control pins Marked 4.3.0 and Prism 1.30.0. The public fixture models the
reader's normalization, two-pass lexer with a destructive inline queue, heading links and language dispatch
using synthetic text and anchor markup.

For each highlighter the check compares both renderers on 213 inputs,
including exact HTML and propagated errors. With the reader's original
Prism registrations, three samples without a language fall through to an
unregistered TSX grammar. Both renderers report that error. Register the TSX
grammar explicitly or use [vprismjs](../../packages/vprismjs) for this case.
Both renderers return identical HTML for all 213 samples with vprismjs.

The [benchmark](../../packages/vmarked/bench/results) uses the same pinned
Prism on both sides and checks precomputed HTML digests outside timing.

## Application trial

The application defines and re-exports a documentation component. No page
imports it. The Academy research reader is separate. In a disposable checkout
we held the Messenger dependency constant and compared these three states.
Each passed type checking and built the same 494 files with identical hashes.
The production chunk inventory contained neither the reader nor either
Markdown parser.

| Documentation component | Root Bun lock records |
| --- | ---: |
| Original, with marked and @types/marked | 777 |
| Packed vmarked with its own types | 776 |
| Component and both upstream dependencies removed | 775 |

We recommend the third option for the current application. These numbers
describe trials on Bun 1.5.0, not an adopted change.

For a separate Chrome check we imported the dormant component explicitly.
Vite needs the two original Prism CSS imports to request strings with
`?inline`. The comparison applied that adjustment to both sides. We
compared 213 component outputs and six mounted DOM samples. Both parsers
rendered 210 inputs and reported the same three missing-grammar errors.
Repeating with the [vprismjs theme exports](../../packages/vprismjs) and
no CSS adjustment gave 213 successful matches and the same six paired DOM
checks. The Markdown parser continues to propagate highlighter errors.

Seven focused application test files ran before and after the joint
vkeycode and vmarked substitution. The same two chat tests failed on both
sides because a dialog expected a global `CSS.escape`. Preloading
[vcss-escape](../../packages/vcss-escape) in the test environment gave
31 passing tests on each side.

The combined guide, table and TypeScript example took 39.2% less time on
Node and 31.5% less on Bun with the same Prism control. The isolated Bun
fence result was within the control spread. These measurements do not
imply a production speedup for an unused component.

## Removing the inactive reader

A separate Vite 8 trial removed the unreferenced Markdown component,
marked and its types. The production build had no reader import before
the change. Removing those two dependencies together with the
[unused map example](../google-maps-conformance#dependency-removal-trial)
reduced the site lockfile from 776 to 765 records. All 974 output files
matched by SHA-256, and the type check, 34 route and reader tests and
six UI inventory tests passed. This trial measures installation cost,
with no change to downloaded JavaScript.
