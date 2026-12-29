# Tiptap editor marks

The editor example uses a toolbar that checks the selection, focuses the
editor and toggles a mark. The editor owns the document, history and
selection. VPM supplies the extension and takes Tiptap core as a peer.

- [Underline](../../packages/vtiptap-extension-underline) · [Measurements](../../packages/vtiptap-extension-underline/bench/results)
- [Subscript](../../packages/vtiptap-extension-subscript) · [Measurements](../../packages/vtiptap-extension-subscript/bench/results)
- [Superscript](../../packages/vtiptap-extension-superscript) · [Measurements](../../packages/vtiptap-extension-superscript/bench/results)

The `app` fixture pins extensions 2.11.7 and core 2.27.2. The `current`
fixture pins 3.35.3 throughout. Each test compares the VPM mark with the
corresponding upstream mark in the same editor. Upstream implementations
are test inputs only. Subscript and Superscript share generated source.
After changing `mark-factory.cjs`, rerun `generate.cjs` with `--write` for those two.
The other marks have their own implementations.

Run from the repository root with Node, Bun, npm and Chrome installed.
Set `CHROME_BIN` for a nonstandard Chrome location.

```sh
suite=scripts/tiptap-marks-conformance
for dir in "$suite" "$suite/app" "$suite/current"; do
  npm --prefix "$dir" ci --ignore-scripts --no-audit --no-fund
done
for mark in superscript subscript underline; do
  package=packages/vtiptap-extension-$mark
  case "$mark" in
    superscript|subscript) node "$suite/generate.cjs" "$mark" ;;
  esac
  node --test "$package"/test/*.test.cjs
  bun test "$package"/test/*.test.cjs
  node "$suite/contract.cjs" "$mark"
  bun "$suite/contract.cjs" "$mark"
done
node "$suite/archives.cjs" superscript subscript underline
node "$suite/browser.cjs" superscript subscript
node "$suite/format-browser.cjs" underline
```

The contract runs ESM and CommonJS against both schemas, including cursor
positions, ranged selections and renamed marks. The archive checks install
the packed files offline with npm and Bun, repeat with locked dependencies
and supply each editor peer in turn for runtime and strict type checks.

Chrome exercises toolbar clicks, keyboard shortcuts, pasted HTML, JSON
round trips and the toolbar’s code-block guard. Subscript and Superscript
share a mixed paragraph, overlapping marks, undo and redo. Underline checks
include rich paste with strikethrough. The StarterKit 3 fixture disables
its own Underline before registering the mark under test.

Benchmarks use the current editor and include schema creation,
serialization and a ProseMirror toggle on a selection. The last case
measures the host transaction as well as the mark. The formatting benchmarks
also measure parsing clipboard attributes. The linked reports
include control measurements and raw samples.
