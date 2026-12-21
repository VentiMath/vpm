# VentiLaTeX (VLX)

**VentiLaTeX**, pronounced **“Vee Ell Ex,”** is the math typesetting system
distributed as `vlx`. It is an independent TeX parser and layout engine for VentiMath's web formulas
and problem pictures. One layout produces SVG, accessible MathML and browser
HTML; a Node entry composes complete pages and exports PNGs. There is no engine
selector or KaTeX/MathJax fallback.

VentiMath uses VLX for the site and for problem pictures in Functions.
See the [adoption record](../../docs/ADOPTION.md) for the versions in use.

In the supplied November 3 production
snapshot, all **99,184 formulas accepted by the app's KaTeX 0.16.38 baseline**
render in VLX, across 99,635 extracted expressions and 15,107 documents. The other
451 expressions were rejected by that baseline. After source repairs to
165 live statements, two current rubrics, and 94 answer/choice values, **all 99,635 formulas render**.
The corrections normalize imported macros, restore damaged TeX, and remove stored
math delimiters from bare answer/choice fields. Formula-only rendering is strict. The audit overlays only verified repairs onto the
original dump, not a new full-database snapshot or historical rubric revisions.
This verifies renderability after the caller's existing preprocessing, not visual
equivalence, all possible TeX or a completed application deployment. See the
[aggregate coverage](../../scripts/vlx-conformance/production-coverage.json) and
[browser/accessibility evidence](ACCESSIBILITY.md).

Install the public release with no dependency overrides:

```sh
bun add vlx@https://github.com/VentiMath/vpm/releases/download/vlx-0.3.10/vlx-0.3.10.tgz
```

**0.3.10** adds `\bra`, `\ket`, `\braket`, annotated arrows, logic and
cardinality symbols, contour integrals, first partial derivatives and more
operators. Both `\ket p` and `\ket{p_i}` work. Whole-formula copying keeps
the original source.

For an external theorem citation, supply the display text from the same edition.

```js
const result = renderMath(String.raw`\text{by \Cref{thm:example}}`, {
  referenceText: { 'thm:example': 'Theorem 4.2' }
})
```

Each key resolves to plain text (up to 256 characters). VLX raises
`UNDEFINED_REFERENCE` for a missing key. Pass the same option to the React
components, text, document or PNG renderer, or on the problem picture input.
Ordinary `\label` and `\eqref` numbering stays local to `renderDocument`.

Aligned equations support `alignat` and `alignat*` with up to 16 pairs,
`\intertext` between rows, and `\vdotswithin`. Arrays support
`\cline`, natural-width `\multirow` over empty continuation cells, and an
initial `\renewcommand{\arraystretch}{…}` with a factor from 1 to 8.

The diagram grammar covers `\Qcircuit` grids up to 32 × 32 with labelled
inputs and outputs, wires, bundles, controls, targets, single- and multi-wire
gates and meters. The `\xymatrix` form draws a horizontal pair of arrows with
a labelled `\rtwocell<4>` between them. Other diagram dialects and arbitrary
macro redefinitions remain unsupported.

**0.3.9** adds Fraktur letters. Use `\mathfrak p_i` to style only the base,
`A_\mathfrak p` to style the subscript, or `\mathfrak{pq}` for a group.
All 52 letters use the same outlines and metrics as their Unicode equivalents.
MathML carries the corresponding characters, including ℭ, ℌ, ℑ, ℜ and ℨ.
Copying a whole formula retains the original TeX. The same release supports
`\bgroup\restriction_{K}\egroup`, `\twoheadrightarrow` and `\trianglelefteq`.

**0.3.8** restores mounted formulas after a renderer retry. It also corrects
unary signs after punctuation, row spacing, display fractions, macro boundaries
and alignment gaps. See [equation layout](#equation-layout) for details.

**0.3.2** copies partial selections as TeX. With the React components or
`observeMath`, selecting the base and exponent of `n^6-1` copies `$n^6$`,
without the unselected `-1`; selecting only the exponent copies `$6$`.
Fractions, subscripts, roots and other structural notation are retained around
the selected content. Whole expressions retain their exact original source.
Inline copies use `$…$`, display copies use `\[ … \]`, and mixed selections
retain surrounding prose. Answer fields in storage still require bare TeX;
clipboard delimiters are not part of that storage format.

The web output carries selection structure; exported SVG/PNG geometry and
MathML remain unchanged. Desktop Chrome mouse and keyboard selection is tested.
Physical Android/iOS selection handles remain unverified. See
[selection verification](../../scripts/vlx-conformance/README.md#selection-and-copy)
and [measured rendering cost](bench/results/selection-tex/README.md).

The release pins its VPM dependency to a sibling archive. See the
[installation and verification recipe](../../docs/INSTALLATION.md#vlx-math-rendering).
Versions identify this original API, not upstream engine compatibility.
**0.2.3** typesets `itemize`/`enumerate` in problem pictures and preserves
apostrophe/closing-quote context after inline math. Lists use hanging indentation,
numbered or custom labels, and bounded nesting.

**0.2.2** added the Unicode fractions, ordinals, accents and custom operator
symbols needed by the problem-picture corpus. It preserves fullwidth punctuation
and hides unused soft hyphens without silently dropping unknown characters.
**0.2.1** fixed indexed-root degree placement in all outputs. Problem pictures
now use display sizing for standalone paragraph formulas, bold choice labels,
and ordinary paragraph spacing for break-only math. It retains the document-scoped
equation references introduced in **0.2.0**. The install above selects
that API; VentiMath main `e14f4023` pins it in both frontend and Functions
manifests. Release availability, source adoption and deployment are separate.

The release retains r7's native React SVG and MathML rendering. It uses
no `dangerouslySetInnerHTML`, HTML parser or markup insertion in the React path.
The same parser and layout rules emit structured nodes for React and escaped
strings for the HTML, SVG, MathML and image APIs. Unchanged and changed formulas
retain their outer DOM node; lazy loading, strict bare-TeX input, per-formula
fallbacks and provider defaults remain supported. Existing release assets are
unchanged.

VLX has a useful independent scope for an npm release: native React rendering,
a shared browser/image layout, document references and verified VentiMath corpus
coverage. It is not established as universally superior to KaTeX or MathJax.
The [current performance comparison](bench/results/README.md) measures five
uncached formulas on each runtime, not typography, complete TeX coverage or
end-to-end application latency. [KaTeX's supported-function catalog](https://katex.org/docs/supported)
is broader than the VentiMath corpus contract: direct 0.19.1/0.2.3 probes
render `\genfrac`, `\mathchoice`, `\raisebox` and `\xleftrightarrow` in KaTeX
and reject them in VLX. [MathJax's speech, Braille and
interactive expression exploration](https://docs.mathjax.org/en/latest/basic/accessibility.html)
provide capabilities VLX does not currently supply. Reader/browser acceptance
and broader typography evaluation remain explicit work before making a general
replacement recommendation.

An **npm registry mirror is planned** for VentiLaTeX. It will distribute the same
implementation and versioned API, with the same licenses and provenance. GitHub
Release archives are the current distribution channel; npm publication is future
work. The package name and import paths remain `vlx` and `vlx/*`.

```js
import { createRenderer } from 'vlx';
const renderer = createRenderer();
const content = renderer.renderText(String.raw`Find $x$ if \(x^2=9\).`);
const expression = renderer.renderMath(String.raw`\binom{n}{2}+f''(x)`, {
  display: true, fontSize: 24,
});
// content.html; expression.html, .svg, .mathml, .width, .height, .baseline
```

React 19 applications can use the optional entry directly:

```tsx
import { InlineMath, DisplayMath, MathText } from 'vlx/react';

<InlineMath tex="x^2" />
<DisplayMath tex={String.raw`\cfrac{1}{2+\cfrac{1}{3}}`} />
<MathText source={String.raw`Find $x$; unsupported $\unknown$ stays as text.`} />
```

The React entry loads the renderer and glyph pool on first math use; `MathText`
skips that load for plain prose. Once `preloadMath()` resolves, rendering is synchronous on the
first pass, including server rendering. `loadingFallback`
customizes the loading state; `fallback` accepts a React node or `(error, source)`
callback for a failed formula. Defaults preserve source as text. Lifecycle and
copy/scroll observers are mounted and cleaned up by the components. React is an
optional peer, not a dependency of the core entry.

The React adapter uses normal element reconciliation, with a bounded cache of
rendered expressions. Initial mounts and updates work under Trusted Types
without a permissive HTML policy. Prose and fallbacks remain React text/nodes;
caller-provided HTML is not an input API. See the [r6/r7 measurements](bench/results/react-r7.md)
for initial mounts, changed formulas, unchanged parent updates and string output.
Changed-formula and unchanged-paper updates improve in the Chrome measurements;
uncached string generation remains slower than r6. Initial browser mounts do
not show an established direction across controls.
The shared stylesheet supplies oblique MathML styling and forced system colors;
React installs it automatically. Static SSR pages import `vlx/styles.css` once.

```tsx
import { MathProvider } from 'vlx/react';
<MathProvider scrollLabel="Scrollable formula" loadingFallback={null}>
  <InlineMath tex="x^2" />
</MathProvider>
```

Nested providers inherit omitted settings; explicit component props take precedence.

HTML inherits the surrounding color and font size unless `fontSize` is supplied.
Set `--vlx-scale` on a parent or the React `style` prop to scale that size. Display
math is centered when it fits; `--vlx-display-margin: 0` requests left alignment.
Standalone SVG defaults to 16 px and black ink. Use `observeMath(host)` from
`vlx/dom` after mounting HTML for keyboard scrolling of oversized expressions and
copying selected formulas as TeX; call its cleanup function on unmount.
React and `observeMath` install the small forced-colors stylesheet once per document.
For static HTML without either lifecycle, import `vlx/styles.css` once in the page,
or call `installMathStyles(document)` from `vlx/dom`. No per-formula style tag ships.

The browser entry has no executable upstream engine dependency. Its VPM dependencies, `vpngjs` and `vresvg`, validate figures and draw PNGs in
the separate Node image entries; neither is loaded by browser math. Node 24 and Bun are supported.

```js
import { renderProblemSvg, renderProblemPng } from 'vlx/problem';
const problem = {
  statement: String.raw`Find $x$ when $3x+2=17$.`,
  options: { A: '3', B: '4', C: '5', D: '6' },
};
const page = renderProblemSvg(problem); // {svg, width, height}
const bytes = renderProblemPng(problem); // Buffer, typed as Uint8Array
```

The source PNG methods use VPM's independently written rasterizer, shared through
`vresvg` starting in 0.3.3. They
flatten the same glyph paths, draw rules and curves, composite embedded PNG
figures and encode RGBA PNGs with the runtime's built-in zlib. No upstream resvg package,
native addon, system font or external image lookup is required.
`renderPng(renderer, tex, {scale: 2, background: 'white'})` remains available from
`vlx/png`; page methods retain the API shown above.

**0.3.4 corrects the geometry-budget rejection of long Discord pages.**
Geometry is bounded per live path (two million flattened points), while each
path instance also consumes the cumulative 300-million work budget. Reused and
invisible paths are charged too. The 26,000-character synthetic statement now
renders at 960 × 15,628, and an exact 8,192-layout-item page renders at
960 × 15,978. Both retain the reference RGBA pixels; oversized individual
paths and excessive total work still reject. Text, layout-item, SVG, pixel and
image limits are unchanged. This builds on 0.3.3's active-edge work accounting.
Browser output is unchanged. This is an acceptance fix, not a claim to close
the speed gap with native resvg.

This rasterizer accepts only VLX's own generated drawing vocabulary. It is not
an implementation of resvg's general SVG, CSS or font API. Fixed font outlines
retain their existing attribution. Image/pixel/geometry/work budgets still fail
explicitly. Vector and browser output are unchanged. Antialiasing differs from
resvg along edges; the tests check dimensions, ink placement, thin rules, holes,
colors, transparency and embedded figures rather than byte-identical PNGs.

**0.3.5 accelerates PNG rendering while preserving 0.3.4 pixels and limits.**
The shared renderer runs its owned scan converter and lossless PNG filters in a
portable WebAssembly module compiled from committed C source. Path parsing
allocates less temporary data, and compression favors lower latency. Chunked
filtering uses at most 1 MiB of scratch instead of a second full-page buffer. This does
not load a native addon or upstream renderer. Compressed PNG bytes can differ;
decoded RGBA and browser/SVG output do not. [Measurements](../vresvg/bench/README.md)
include cold application calls, native controls, and peak process memory.

**0.3.6 reduces handwriting scan work and retained memory.** Vertex boundaries
are sorted once per path and merged with the existing subrows. Compact hit
records retain stable ties and exactly the same work charges. Unique pen paths
bypass the font-outline caches; retained font keys own their string storage, so
a short cached path cannot hold a whole SVG page alive. Antialiasing, PNG encoding,
browser output and all input/work limits stay unchanged. Repeated-request memory
checks and the remaining native-speed gap are included in the measurements.

VentiMath main `9e68efc4` has adopted 0.3.4 and `vresvg`, removing native resvg.
Update both [release pins](../../docs/INSTALLATION.md#handwritten-writeup-pictures)
for the performance update. Deployment and application verification of the new
revision remain separate; native handwriting is still faster.

A failed renderer download uses the formula fallback (source by default).
`preloadMath()` rejects with the transport error. Calling it again or rendering
new math starts another attempt. A successful retry restores mounted formulas.

## Automatic equation references (0.2.0)

Render one complete reference scope with `renderDocument`, or with
`createRenderer().renderDocument`. Definitions may follow their references:

```js
import { renderDocument } from 'vlx';
const source = String.raw`See \eqref{area}.
\begin{equation}A=\pi r^2\label{area}\end{equation}`;
const result = renderDocument(source, { idPrefix: 'lesson-area' });
// result.html, .equations, .references, .nextNumber, .diagnostics
```

React uses the same parser/layout and native SVG/MathML elements:

```tsx
import { MathDocument } from 'vlx/react';
<MathDocument source={source} startNumber={1} />
```

`MathDocument` generates an SSR-stable ID prefix with React's `useId`. The string
API defaults to `vlx`; supply different `idPrefix` values when inserting multiple
documents into one page. Separately rendered/hydrated React roots need distinct
React `identifierPrefix` settings or explicit document prefixes. Prefixes start with an ASCII letter and contain at most
128 ASCII letters, digits, underscores or hyphens. Label-derived targets survive
renumbering; unchanged React renders retain their DOM and focus.

- `numbering: 'ams'` (default) numbers unstarred `equation`, `align` and `gather`
  environments. `align` and `gather` number each row. Starred forms do not get
  automatic numbers. These top-level environments work directly in prose.
- `'all'` also numbers ordinary display math; `'none'` keeps only explicit tags.
  `startNumber` defaults to 1. Numbers are local to this call/component, not shared
  with other documents or the expression cache.
- `\label{area}`, `\ref{area}` and `\eqref{area}` work across formulas in the same
  source. References work in prose or math; `eqref` adds parentheses. Keys contain
  1–128 ASCII letters, digits or `_ : . / -`, with no whitespace and starting with
  a letter, digit or underscore. Multiple labels may identify the same equation.
- `\tag{A}` displays `(A)`; `\tag*{A}` displays `A`. Explicit tags do not advance
  the automatic counter. `\notag`/`\nonumber` suppress a row's automatic number.
  A label needs either a number or a tag; duplicate/missing labels are errors.
- String rendering throws on errors by default. `{errorMode: 'source'}` preserves
  the affected formula as escaped source, retains valid siblings and reports
  diagnostics. Invalid definitions do not consume numbers. React has the same
  per-formula source fallback, with the existing `fallback` customization.

References are keyboard-operable links with accessible names and visible focus.
They target the containing equation block; a reference to an `align`/`gather` row
currently focuses that whole block. Import `vlx/styles.css` for static HTML; React
installs the shared rules. Chrome keyboard and accessibility-tree checks pass;
actual screen-reader speech and other browser engines still need acceptance.

This is a bounded document feature, not a general LaTeX compiler: at most 1,024
numbered/tagged equations, 4,096 references, 32 labels per equation and a counter
up to 1,000,000. Custom tags support text, symbols, font styles and scripts, not
arbitrary nested math. Cross-document references, arbitrary TeX counters and
`subequations` are outside this API. The problem-picture entry has not been
migrated to document numbering. Existing `renderMath`/`renderText` and React
formula/text components keep their previous behavior.

The [equation tests](test/equations.test.cjs) compare numbering/tag rules with
MathJax 4.1.3. [Process-isolated benchmarks](bench/equation-results/README.md)
compare full document rendering and check the existing formula/text paths.

## Supported scope

- `$…$`, `$$…$$`, `\(…\)` and `\[…\]`, brace-aware closing delimiters,
  escaped currency, comments and source spans. Unclosed math is reported by
  `parse()`. Rendering throws by default; `renderText(source, {errorMode: 'source'})`
  preserves a failed formula as escaped source and renders its valid siblings,
  with diagnostics and source spans. Prose is escaped, never interpreted as HTML.
- Fractions and infix `\over`, indexed roots, scripts and primes, binomials,
  common Greek/math symbols, named operators, integrals and display limits.
- Congruence, similarity, divisibility and slanted inequalities, including
  `\cong`, `\sim`, `\simeq`, `\mid`, `\nmid`, `\leqslant`, `\geqslant`,
  `\nsim`, `\ncong` and `\nparallel`. `\not` accepts a single symbol (optionally
  braced), using a dedicated negated glyph when available and a diagonal strike
  otherwise. Negating an arbitrary compound expression remains unsupported.
- Explicit inline/display line breaks, atom-class wrappers such as `\mathbin`,
  continued fractions (`\cfrac`), infix `\choose`, operator annotations,
  delimiter aliases, circled text, cancellation, rules and the production-used
  Latin, currency and mathematical glyphs. Line breaks are honored in both modes;
  KaTeX ignores top-level breaks in display mode.
- Napkin logic notation: `\implies` with AMS thick spacing, and `\bigwedge` /
  `\bigvee` with real large-operator outlines and inline/display limits. All
  emitters share the same layout; partial copying preserves these operators.
  Author-specific macros such as `\sign` must be defined by the caller.
- Math font variants, nested styled text with inline math, phantom boxes, scoped
  colors, arrows, hats, bars, arcs, braces, enclosures and explicit dimensions.
- Matrices, arrays, aligned/gathered equations, cases, solid/dashed rules and
  spanning cells. Explicit tags work in formula rendering; the new document API
  adds automatic numbering and references within one source.
- Leading bounded `\newcommand` definitions with braced arguments, scoped to one
  expression. Built-in redefinitions, recursive expansion and unsupported commands
  fail explicitly.
- Per-renderer bounded LRU caching with immutable results and `clearCache()`.

The page entry handles paragraphs, soft newlines, two-space hard breaks, outlined
prose, inline and display math, ordered text/image parts, a main figure, and
alphabetically ordered text/picture choices with bold labels. A formula alone in
a paragraph uses display style unless its TeX explicitly selects another style.
Break-only math such as `$\\$` advances paragraph flow, retaining repeated breaks
and explicit extra spacing. Touching word/math/punctuation
fragments stay together when lines wrap. Figures preserve aspect ratio and fit
within the 960 px page's 36 px margins; text is 28 px. A stored figure's `width`
is measured against a 16 px source page. Figure choices replace their text
placeholder; `includesChoiceLabel: true` suppresses a duplicate label.

Problem prose recognizes `\begin{itemize}` / `\begin{enumerate}`, `\item`
and matching endings outside math. Bullets and decimal numbers have hanging
indentation; explicit labels such as `\item[(a)]` and `\item[($N$)]` retain
their content. Numbering restarts per list. Up to eight levels and 256 characters
per label are accepted, subject to the page-width budget. List styling options,
custom counter commands and arbitrary document environments are outside this
entry. Malformed lists throw instead of printing raw control sequences.

`statementParts`, when supplied, replaces `statement`; adjacent text parts are
joined before parsing. Figures must be supplied as PNG bytes, not URLs. CRC,
format, byte, dimension and pixel validation precede embedding. Page input,
item counts, image totals, SVG size and raster pixels are bounded. Unknown TeX
or corrupt images cause an error rather than a missing formula or diagram.

`renderMath()`, `InlineMath` and `DisplayMath` require **bare TeX**, such as
`10^{100^{100}}`. Outer `$…$`, `$$…$$`, `\(…\)` and `\[…\]` wrappers are errors.
Fix stored answer/choice values at ingestion; the renderer does not strip their
delimiters or repair malformed syntax. `renderText()` and `MathText` are the prose
entries and intentionally recognize delimited math.

`\textsl` uses sheared roman outlines; `\o`/`\O` mean the letters ø/Ø, never the
empty-set symbol. Array column specs accept `@{}` and bounded, nonnegative
`@{\hspace{dimension}}` inserts. Row-leading `\vspace{dimension}` adds space
after that row. General inserted math, negative skips and arbitrary TeX spacing
programs are not supported. Literal non-whitespace control characters are errors.

`renderMath()` and page methods are synchronous. `parseMath()` is an experimental
inspection API. `VlxError` distinguishes syntax, glyph and resource-limit failures.
Legacy prose commands outside the documented page-list support remain caller work;
`renderText()` segments prose and math and is not a LaTeX document compiler.

## Evidence

- All **8,470 math spans** and **1,275 full statements** in 89 local ingestion files
  render after the application's existing normalization. The corpus includes
  olympiad and university contest material. It is a local snapshot, not a complete
  inventory of production data. Only aggregate counts and hashes are committed in
  the [coverage record](../../scripts/vlx-conformance/app-coverage.json).
- All **28 unchanged application problem-picture tests** pass through VLX on Bun,
  including paragraph/image geometry, rules, choices and corruption rejection.
  Private tests are loaded from Git into a temporary directory, never copied here.
- The 0.2.1 picture checks reproduce all four reported defects on 0.2.0 and pass
  after the fixes. The saved November 3 full-problem corpus still renders
  **20,835 of 20,835** records with 0.2.2 after 28 glyph failures were fixed and
  four statement-only source repairs were separately applied and verified.
  Broken delimiters and corrupt control characters still fail; the package does
  not guess their intended meaning. Figures in this check are synthetic placeholders with
  recorded widths, so this is not visual acceptance of every production picture.
- All 83 list-bearing statements in the saved corpus render as lists in 0.2.3.
  This is separate from the corpus-wide no-exception count: literal TeX had
  previously counted as a successful draw. Synthetic checks now verify markers,
  hanging wraps, nesting, labels, figures and rejection of malformed lists.
- [Public tests](test/contracts.test.cjs), [page checks](test/problem.test.cjs) and
  [53 synthetic notation cases](../../scripts/vlx-conformance/README.md) run on
  Node 24 and Bun. MathJax 4.1.3 supplies semantic/visual controls and KaTeX 0.19.1
  supplies capability/performance controls. Token comparison normalizes equivalent
  font characters, double primes and invisible operator markers; it is not a proof
  of full accessibility or visual equivalence.
- Clean npm/Bun archives exercise CJS/ESM, TypeScript 7 without ambient DOM/Node
  types, browser bundling, sibling VPM dependencies and PNG rasterization without resvg.
  [Benchmarks](bench/results/README.md) keep all balanced process pairs, source
  hashes and identical-source controls.

The [0.2.3 prose benchmark](bench/prose-results/README.md) checks existing
formula and prose/choice paths against 0.2.2. The new list layout is covered by
geometric/semantic tests; raw control text in the baseline is not a valid
performance comparator for formatted lists.

The [0.2.2 Unicode benchmark](bench/unicode-results/README.md) checks the existing
formula and prose/choice paths against 0.2.1. Missing-glyph failures are not
counted as faster renders.

The [0.2.1 picture benchmark](bench/picture-results/README.md) compares unchanged
inputs against 0.2.0 in isolated Node 24 and Bun processes. No measured direction
is established beyond controls: corrected full-picture PNG medians are +4.9%
on Node and +1.1% on Bun, with appreciable process variation. Corrected output
has deliberately different geometry; this is not a throughput claim.

Historical r3 whole-page comparisons against the app renderer measured 45.6% and 26.8%
less time on Node for synthetic prose/choices and array/figure PNGs respectively.
Bun measured 24.5% less time for the array/figure case; its prose/choices direction
was unestablished because of control noise. The [coverage record](../../scripts/vlx-conformance/app-coverage.json)
contains the summary and source hash; the [local benchmark runner](../../scripts/vlx-conformance/bench-app.cjs)
reproduces these checks without copying application code into VPM. These are
steady-state local workloads, not deployed latency guarantees.

The font data is an **823 KB subset of New Computer Modern metrics/outlines**,
including the needed math variants and Latin prose characters. It comes from
`@mathjax/mathjax-newcm-font` 4.1.3 and retains its [license and attribution](font/NOTICE).
Identical outlines share one path pool (822,689 bytes total, up 38,346 bytes
from 0.2.1 for the new glyphs and still below the 896,594 bytes in r2). The React dynamic entry keeps that data out of
the initial application chunk when the bundler supports code splitting.
[Extraction](../../scripts/vlx-conformance/build-font.cjs) is reproducible; no
upstream parser, layout or loader implementation ships. See [provenance](PROVENANCE.json).

Typography remains original: spacing, accents, radicals, scripts and delimiter
sizing differ from the reference engines and need broader visual acceptance.
Chrome exposes the expected structured math, and theme, zoom, reflow and keyboard
checks pass. Actual VoiceOver/NVDA behavior, other browser engines and interactive
equation exploration still need validation.
Arbitrary TeX packages, advanced macro programming, cross-document references
and every Unicode glyph are outside this verified scope. VentiMath frontend source
uses 0.2.3, as does the Discord problem-picture caller on main `e14f4023`.
The latter calls `renderProblemPng` from `vlx/problem` in Functions. Browser and assistive-technology acceptance remains open, as recorded
in [ACCESSIBILITY.md](ACCESSIBILITY.md), without labeling the implementation
or frontend adoption unfinished.

The owned rasterizer is checked against resvg 2.6.2 on 1,800 identical drawings,
including all 1,662 shipped glyph outlines, formulas at two resolutions and six
complete synthetic pages. Edge pixels need not match: small accents/thin rules
show the largest relative antialiasing difference (19.8% of their small ink
area); solid marks stay within one pixel in both directions. Separate analytic
pixel tests verify fill holes, fractional coverage, stroke widths, dash gaps,
transparent figure colors and lossless PNG encoding through an independent
decoder. The current app's 30 unchanged picture-layout tests pass with 69 calls
to the owned renderer. These checks do not imply a new production-wide audit.

PNG rasterization now scans only active edges, reuses bounded glyph geometry at
the required output precision, fills plain rectangles directly and filters PNG
rows without scoring two alternatives per byte. No complete image is cached.
The 1,800 controls retain identical decoded pixels relative to the original
owned renderer; path, sampling and image budgets remain enforced on cache hits.
The [isolated measurements](bench/raster-optimized/README.md) retain both the
native control and the previous owned renderer. Compression bytes/sizes may
change; this is a lossless pixel-preserving optimization, not resvg pixel parity.

The optimized Node 24 measurements reduce owned formula/page PNG time by about
80%, and figure-page time by 70%. A complete synthetic page takes 6.2 ms versus
3.1 ms for native resvg, rather than the earlier roughly tenfold gap. Bun's
complete-page comparison is 4.4 ms versus 3.1 ms; figure pages still regress and
its previous-renderer controls are very noisy. Native parity is not claimed.

## Three.js books and parchment

The [surface example](../../examples/vlx-three) maps VLX's SVG outlines onto
curved page textures while retaining source TeX and a selectable MathML reading
view. It is checked against Three.js 0.184.0 and 0.187.0 and adds no Three.js
runtime dependency to VLX. The example documents texture budgets and zoom
limits. Live-scene integration and physical-device acceptance remain separate.

VLX and the handwritten-page caller share the independent `vresvg` engine.
PNG APIs retain their `VlxError` contract. Release archives pin all VPM runtime
dependencies; earlier archives are immutable.

### Equation layout

Equation, alignment, gather and split cells use display math. Matrix and array
cells keep text style. A row separator can carry an optional length such as
`\\[4pt]`. Extra spacing is bounded to 64 em and negative adjustments may
remove at most the standard 0.3 em gap. Alignment pairs have a 2 em gutter.
The parser recognizes `\middle` within a paired fence, angle delimiters,
`\dot`, `\ll`, `\gg` and `\propto`.
