# Tiptap editor extensions

The editor uses toolbar actions, typing rules and an image upload placeholder. The editor owns the document, history and
selection. VPM supplies the extension and takes Tiptap core as a peer. Task Item uses the host ProseMirror model types. Link uses
the host's ProseMirror package.

- [Text Align](../../packages/vtiptap-extension-text-align) · [Measurements](../../packages/vtiptap-extension-text-align/bench/results)
- [Link](../../packages/vtiptap-extension-link) · [Measurements](../../packages/vtiptap-extension-link/bench/results)
- [Typography](../../packages/vtiptap-extension-typography) · [Measurements](../../packages/vtiptap-extension-typography/bench/results)
- [Image](../../packages/vtiptap-extension-image) · [Measurements](../../packages/vtiptap-extension-image/bench/results)
- [Task Item](../../packages/vtiptap-extension-task-item) · [Measurements](../../packages/vtiptap-extension-task-item/bench/results)
- [Task List](../../packages/vtiptap-extension-task-list) · [Measurements](../../packages/vtiptap-extension-task-list/bench/results)
- [Bold](../../packages/vtiptap-extension-bold) · [Measurements](../../packages/vtiptap-extension-bold/bench/results)
- [Italic](../../packages/vtiptap-extension-italic) · [Measurements](../../packages/vtiptap-extension-italic/bench/results)
- [Strike](../../packages/vtiptap-extension-strike) · [Measurements](../../packages/vtiptap-extension-strike/bench/results)
- [Code](../../packages/vtiptap-extension-code) · [Measurements](../../packages/vtiptap-extension-code/bench/results)
- [Code Block](../../packages/vtiptap-extension-code-block) · [Measurements](../../packages/vtiptap-extension-code-block/bench/results)
- [Blockquote](../../packages/vtiptap-extension-blockquote) · [Measurements](../../packages/vtiptap-extension-blockquote/bench/results)
- [Heading](../../packages/vtiptap-extension-heading) · [Measurements](../../packages/vtiptap-extension-heading/bench/results)
- [Horizontal Rule](../../packages/vtiptap-extension-horizontal-rule) · [Measurements](../../packages/vtiptap-extension-horizontal-rule/bench/results)
- [Underline](../../packages/vtiptap-extension-underline) · [Measurements](../../packages/vtiptap-extension-underline/bench/results)
- [Highlight](../../packages/vtiptap-extension-highlight) · [Measurements](../../packages/vtiptap-extension-highlight/bench/results)
- [Subscript](../../packages/vtiptap-extension-subscript) · [Measurements](../../packages/vtiptap-extension-subscript/bench/results)
- [Superscript](../../packages/vtiptap-extension-superscript) · [Measurements](../../packages/vtiptap-extension-superscript/bench/results)

The application now uses Tiptap 3.35.3. Heading, Horizontal Rule, Code Block and Blockquote target this version. Horizontal Rule and Code Block use the host ProseMirror state package.
The historical `app` fixture pins StarterKit 2.11.7, Bold, Italic, Strike, Code and Core 2.27.2. The `current`
fixture pins 3.35.3 throughout. Each test compares the VPM extension with the
corresponding upstream extension in the same editor. Upstream implementations
are test inputs only. Subscript and Superscript share generated source.
After changing `mark-factory.cjs`, rerun `generate.cjs` with `--write` for those two.
The other extensions have their own implementations.

Run from the repository root with Node, Bun, npm and Chrome installed.
Set `CHROME_BIN` for a nonstandard Chrome location.

```sh
suite=scripts/tiptap-marks-conformance
for dir in "$suite" "$suite/app" "$suite/current"; do
  npm --prefix "$dir" ci --ignore-scripts --no-audit --no-fund
done
for mark in superscript subscript underline highlight bold italic strike code; do
  package=packages/vtiptap-extension-$mark
  case "$mark" in
    superscript|subscript) node "$suite/generate.cjs" "$mark" ;;
  esac
  node --test "$package"/test/*.test.cjs
  bun test "$package"/test/*.test.cjs
  node "$suite/contract.cjs" "$mark"
  bun "$suite/contract.cjs" "$mark"
done
node "$suite/emphasis-browser.cjs" bold italic
node "$suite/archives.cjs" code-block blockquote heading horizontal-rule
node "$suite/archives.cjs" superscript subscript underline highlight text-align link typography image task-item task-list bold italic strike code
node "$suite/browser.cjs" superscript subscript
node "$suite/format-browser.cjs" underline highlight strike code
node --test packages/vtiptap-extension-image/test/*.test.cjs
bun test packages/vtiptap-extension-image/test/*.test.cjs
node "$suite/image-contract.cjs"
bun "$suite/image-contract.cjs"
node "$suite/image-browser.cjs"
node --test packages/vtiptap-extension-task-item/test/*.test.cjs
bun test packages/vtiptap-extension-task-item/test/*.test.cjs
node "$suite/task-item-contract.cjs"
bun "$suite/task-item-contract.cjs"
node "$suite/task-item-browser.cjs"
node --test packages/vtiptap-extension-task-list/test/*.test.cjs
bun test packages/vtiptap-extension-task-list/test/*.test.cjs
node "$suite/task-list-contract.cjs"
bun "$suite/task-list-contract.cjs"
node "$suite/task-list-browser.cjs"
node --test packages/vtiptap-extension-code-block/test/*.test.cjs
bun test packages/vtiptap-extension-code-block/test/*.test.cjs
node "$suite/code-block-contract.cjs"
bun "$suite/code-block-contract.cjs"
node "$suite/code-block-browser.cjs"
node --test packages/vtiptap-extension-blockquote/test/*.test.cjs
bun test packages/vtiptap-extension-blockquote/test/*.test.cjs
node "$suite/blockquote-contract.cjs"
bun "$suite/blockquote-contract.cjs"
node "$suite/blockquote-browser.cjs"
node --test packages/vtiptap-extension-heading/test/*.test.cjs
bun test packages/vtiptap-extension-heading/test/*.test.cjs
node "$suite/heading-contract.cjs"
bun "$suite/heading-contract.cjs"
node "$suite/heading-browser.cjs"
node --test packages/vtiptap-extension-horizontal-rule/test/*.test.cjs
bun test packages/vtiptap-extension-horizontal-rule/test/*.test.cjs
node "$suite/horizontal-rule-contract.cjs"
bun "$suite/horizontal-rule-contract.cjs"
node "$suite/horizontal-rule-browser.cjs"
node --test packages/vtiptap-extension-typography/test/*.test.cjs
bun test packages/vtiptap-extension-typography/test/*.test.cjs
node "$suite/typography-contract.cjs"
bun "$suite/typography-contract.cjs"
node "$suite/typography-browser.cjs"
node --test packages/vtiptap-extension-link/test/*.test.cjs
bun test packages/vtiptap-extension-link/test/*.test.cjs
node "$suite/link-contract.cjs"
bun "$suite/link-contract.cjs"
node "$suite/link-browser.cjs"
node --test packages/vtiptap-extension-text-align/test/*.test.cjs
bun test packages/vtiptap-extension-text-align/test/*.test.cjs
node "$suite/text-align-contract.cjs"
bun "$suite/text-align-contract.cjs"
node "$suite/text-align-browser.cjs"
```

Text Align checks span headings and paragraphs, four buttons and keyboard shortcuts, a code block, saved HTML and JSON, undo and redo. The current host adds toggle coverage.

Link checks cover the application's non-navigating extension, popover edits,
selection, paste and automatic links. StarterKit 3 disables its built-in Link.
The current comparison uses its locked Link dependency. An additional local
comparison used the application wrapper with both replacements together.
The 28 link states and 14 alignment states matched the original editor.
That comparison checks an isolated editor and the application's link wrapper.
It does not measure the production site.

Typography compares all 22 typing rules, including fraction and multiplication boundaries. Chrome covers undo, pasted text, code, strong text and directional quote settings.

Image checks replace a temporary upload node at its original position, preserve the filename in the alt text and title, reload saved HTML and JSON, and cover undo, paste, shortcuts and inline mode.

A separate local check used the application's React upload component,
placeholder URL callback and editor configuration with all eight VPM
extensions. A synthetic file with a Unicode name produced the same image,
saved HTML and document JSON as the original extensions. The comparison
also covered reloading that HTML and typing a product, arrow and fraction.
This check does not exercise remote file storage.

Task Item checks use the upstream list on both hosts. Chrome compares checkbox changes, undo, redo, nesting, splitting, shorthand and read-only callbacks. Additional assertions check live accessible names and the checkbox indicator.

Task List checks run the paired replacements together and compare toolbar command availability, active state, keyboard toggling, mixed lists and clipboard HTML. The command checks also run against the original item.

The contract runs ESM and CommonJS against both schemas, including cursor
positions, ranged selections and renamed marks. The archive checks install
the packed files offline with npm and Bun, repeat with locked dependencies
and supply each editor peer in turn for runtime and strict type checks.

Chrome exercises toolbar clicks, keyboard shortcuts, pasted HTML, JSON
round trips and the toolbar’s code-block guard. Subscript and Superscript
share a mixed paragraph, overlapping marks, undo and redo. Underline checks
include rich paste with strikethrough. The StarterKit 3 fixture disables
its own Underline before registering the mark under test. Highlight
checks cover all five palette variables, switching, clearing while
preserving underline, HTML and JSON round trips, keyboard shortcuts and
paste. A separate comparison exercises both double-equals rules on 3,375
input strings per host and module format.

The Text Align benchmarks cover inline style parsing, heading serialization,
and a transaction on two block types. Link measures three detected links in
a fixed prose sample, validation of five different anchor targets, rendering
one link, and schema creation. Both drivers use the current fixture.

Typography measures initialization, scanning successive typed prefixes,
six shorthand matches and a long number without an operator. Image measures
schema creation, a document transaction replacing the upload placeholder,
image serialization and four typed endings. Timings exclude file handling
and the progress timer.

The Task Item browser check pairs the item with the host list. The Task
List check replaces both nodes together. It exercises the toolbar's list
command, selection, nesting, keyboard shortcut, clipboard and persistence.
Each checklist benchmark replaces just one extension. The wrapping case
routes the named command to a ProseMirror transaction on the same three
selected paragraphs. It excludes DOM updates and toolbar rendering.

Bold and Italic are supplied through StarterKit. The browser check disables that
registration before adding both marks to each editor. It also checks mixed
selection, saved mark order and independent clearing. Each editor matched
across 57 browser states. In each package, keep `emphasis.cjs` in sync with
the file in this directory.
The contract checks the bytes and compares both module formats on typing
and paste cases. The benchmark covers schema setup, serialization,
typed and pasted delimiter scans and the host selection transaction.

A separate React check used the application's extension configuration,
saved example and toolbar functions. In each host, replacing all twelve
extensions together preserved the HTML and JSON for the full example,
the toolbar state when both marks overlapped and the code block guard.
This check substituted Bold and Italic inside StarterKit. The 3.35.3
configuration disabled StarterKit's Link, Underline and TrailingNode
because the application already registers them. This was an isolated
editor check. It did not migrate the application or exercise the rest
of the page.

Strike checks include the host shortcut, toolbar, saved JSON and HTML,
legacy tags, typed and pasted tilde pairs, and both orders of a combined
underline and strikethrough decoration. The CSS keyword test also checks
the intentional difference for partial and uppercase names.
The benchmark includes decoration parsing, typed and pasted corrections,
registration, serialization and a host selection transaction.

The formatting comparison runs Underline, Highlight, Strike and Code
together. Chrome matched 86 shared states per host. Eight additional
checks on each host exercise a typed or pasted backtick span directly
after a parenthesis, a letter, π or an emoji. The 2.27.2 control loses
one UTF-16 code unit. VPM on both hosts and the 3.35.3 control preserve
the prefix. The code contract compares 3,950 strings per module format
with the current finder and expression outputs. The 2.27.2 mark did
not export the function-based finders.

The isolated React check also ran with all fourteen replacements,
including Strike and Code inside StarterKit. HTML and JSON round trips,
toolbar state and the code block guard matched on both hosts. This
completed the inline mark buttons used by the example.

Code benchmarks use the current function-based finders. The typing
case advances through the characters of a sentence after a paragraph
and counts matched content. A single unchanging input that never
matched gave a near-zero reading on Bun and was discarded. Timings
exclude the browser and React.

The original four mark benchmarks use the current editor and include schema creation,
serialization and a ProseMirror toggle on a selection. The last case
measures the host transaction as well as the mark. The formatting benchmarks
also measure parsing clipboard attributes. The Highlight case rotates
five CSS variables and three inline styles. This isolates attribute
parsing from DOM and clipboard event costs. The linked reports include
control measurements and raw samples.

The Subscript and Superscript recordings use the earlier fixture lock
from [the original marks commit](https://github.com/VentiMath/vpm/tree/2aaf3ad2/scripts/tiptap-marks-conformance).
Use that revision to verify their original source hashes.

## Tiptap 3.35.3 release

The release packs 16 independent extensions from one Git commit. The application
provides Core, ProseMirror and StarterKit. Register each extension once as in
[the combined editor](release-editor.mts). Keep any application customization of
Link and trailing paragraphs. The `current` fixture supplies the upstream control.

```sh
node scripts/pack-app-release.cjs --family vtiptap-extensions --tag vtiptap-extensions-3.35.3 --ref HEAD --out "$out"
node scripts/check-app-release.cjs "$out"
node scripts/check-app-release.cjs "$out" --published
```

Use a new empty output directory. The last check, run after publication,
compares every asset with the staged files. Both checks use clean and frozen
npm and Bun installs with a shared 3.35.3 host, strict TypeScript, Node, Bun
and Chrome. They exercise the 16 packages together, including nested tasks,
history, silent content loading, formatting, links and images.

## StarterKit, Heading and Horizontal Rule

The original [StarterKit](../../packages/vtiptap-starter-kit) release combines ten VPM extensions
with the shared Core, PM and six supporting Tiptap packages. Revision 2
replaces those six packages while keeping Core and PM shared. The contract
compares order and independent switches. The browser exercises history,
silent loading, nested lists, links, headings, dividers and hard breaks.

```sh
node --test packages/vtiptap-extension-paragraph/test/*.test.cjs
bun test packages/vtiptap-extension-paragraph/test/*.test.cjs
node scripts/tiptap-marks-conformance/paragraph-contract.cjs
bun scripts/tiptap-marks-conformance/paragraph-contract.cjs
node scripts/tiptap-marks-conformance/paragraph-browser.cjs
node scripts/tiptap-marks-conformance/archives.cjs paragraph
node --test packages/vtiptap-extension-hard-break/test/*.test.cjs
bun test packages/vtiptap-extension-hard-break/test/*.test.cjs
node scripts/tiptap-marks-conformance/hard-break-contract.cjs
bun scripts/tiptap-marks-conformance/hard-break-contract.cjs
node scripts/tiptap-marks-conformance/hard-break-browser.cjs
node scripts/tiptap-marks-conformance/archives.cjs hard-break
node --test packages/vtiptap-extension-document/test/*.test.cjs
node scripts/tiptap-marks-conformance/document-contract.cjs
node scripts/tiptap-marks-conformance/document-browser.cjs
bun test packages/vtiptap-extension-document/test/*.test.cjs
bun scripts/tiptap-marks-conformance/document-contract.cjs
node scripts/tiptap-marks-conformance/archives.cjs document
node --test packages/vtiptap-extension-text/test/*.test.cjs
node scripts/tiptap-marks-conformance/text-contract.cjs
node scripts/tiptap-marks-conformance/text-browser.cjs
bun test packages/vtiptap-extension-text/test/*.test.cjs
bun scripts/tiptap-marks-conformance/text-contract.cjs
node scripts/tiptap-marks-conformance/archives.cjs text
node --test packages/vtiptap-extension-list/test/*.test.cjs
node scripts/tiptap-marks-conformance/list-contract.cjs
node scripts/tiptap-marks-conformance/list-browser.cjs
bun test packages/vtiptap-extension-list/test/*.test.cjs
bun scripts/tiptap-marks-conformance/list-contract.cjs
node scripts/tiptap-marks-conformance/archives.cjs list
node --test packages/vtiptap-extensions/test/*.test.cjs
node scripts/tiptap-marks-conformance/extensions-contract.cjs
node scripts/tiptap-marks-conformance/extensions-browser.cjs
bun test packages/vtiptap-extensions/test/*.test.cjs
bun scripts/tiptap-marks-conformance/extensions-contract.cjs
node scripts/tiptap-marks-conformance/archives.cjs extensions
node --test packages/vtiptap-starter-kit/test/*.test.cjs
bun test packages/vtiptap-starter-kit/test/*.test.cjs
node scripts/tiptap-marks-conformance/starter-kit-contract.cjs
bun scripts/tiptap-marks-conformance/starter-kit-contract.cjs
node scripts/tiptap-marks-conformance/starter-kit-browser.cjs
node scripts/pack-app-release.cjs --family vtiptap-starter-kit --tag vtiptap-starter-kit-3.35.3-r2 --ref vtiptap-starter-kit-3.35.3-r2 --out "$out"
node scripts/check-app-release.cjs "$out"
node scripts/check-app-release.cjs "$out" --published
```

The workspace kit adds four VPM nodes, lists and editor services.
Paragraph and Hard Break cover alignment, nested lists, heading toggles,
the paragraph after a divider and typed breaks with and without active marks.
Document covers empty input, invalid roots, mixed blocks and silent HTML and
JSON imports. Text covers marked ranges, Unicode, HTML escaping and code
whitespace.

The list comparison checks the toolbar commands, indentation, typed and
pasted markers, and deletion at nested boundaries. It registers TaskItem
and TaskList separately. The service comparison checks history grouping
and depth, undo and redo shortcuts, drop and gap cursors, and the option
to disable trailing blocks when the application supplies its own plugin.

The node benchmarks use the same Tiptap host on both sides. The Document
and Text cases include a synthetic sample with 11 paragraphs and 43 text
runs. Most of the work happens in the host schema, so the timings describe
the full operations. They do not measure browser rendering.

Use a fresh tag for a new release. The command above reproduces the
second revision from its tagged source.

Before publication the Bun check installs the existing pins and local leaf
archives, then extracts the exact kit archive. After publication the consumer
installs only the kit URL and the two host peers from a clean directory.
The release check requires one shared Core and PM and verifies that each
upstream package replaced in the tested revision cannot resolve.

### Ordered list correction

Use a separate archive for the List correction. Keep StarterKit r2 and both
editor host pins. The consumer override replaces the List request inside the
kit. The release check resolves List from StarterKit, verifies every installed
file against the manifest after fresh and locked installs, and checks the
shared PM classes. The Chrome trial covers both loading and pasting HTML and
pasting text through an actual clipboard event.

```sh
node scripts/pack-app-release.cjs --family vtiptap-extension-list --tag vtiptap-extension-list-3.35.3 --ref HEAD --out "$out"
node scripts/check-app-release.cjs "$out"
node scripts/check-app-release.cjs "$out" --published
```
