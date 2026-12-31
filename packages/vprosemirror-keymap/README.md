# vprosemirror-keymap

Independent shortcut bindings and keymap plugins targeting
**prosemirror-keymap 1.2.3**, the current and VentiMath-installed version. Runtime
dependencies are `vw3c-keyname` 2.2.8 and `vprosemirror-state` 1.4.4.

```js
import { keymap } from "vprosemirror-keymap";

const shortcuts = keymap({
  "Mod-b": toggleBold,
  Enter: insertParagraph,
});
// Include shortcuts in EditorState's plugins array.
```

`keydownHandler(bindings)` also returns a handler for an existing view or plugin.
Commands receive the current state, dispatch function and view. Returning `true`
handles a key; returning `false` permits the next binding fallback or plugin.

## Implementation and compatibility

Each keymap compiles its bindings into a table indexed by the modifier mask.
An extension with no matching modifier combination skips reading the key name.
Shift can also select an unshifted binding for a literal character. Aliases,
modifier order, literal dash/Space keys, duplicate-binding precedence, Apple
`Mod`, shifted literal characters, non-US modifier fallbacks and Windows AltGraph
behavior match the published 1.2.3 runtime. Bindings are snapshotted at construction.

Only **own enumerable** binding definitions are registered; upstream also includes
inherited definitions. Prototype-like names remain usable as explicit own keys.
No upstream runtime source is shipped. The helper does not replace the editor
view, prevent default itself or implement native keyboard layouts/IME.

All editor imports must resolve one coherent model/state/transform graph. State's
optional `vprosemirror-view` peer supplies TypeScript view declarations; this
package does not import the view runtime. Browser consumers use DOM declarations.

## SimpleEditor integration

Keep one copy each of State, Model and Transform. Bun may install each
archive under both the original name used by the PM host and the VPM name
used by the keymap. Separate copies produce duplicate plugin keys or
incompatible fragments. See the [tested directory aliases](../../scripts/tiptap-host-conformance/README.md).

An isolated VentiMath trial with the editable VPM graph passed typechecking
and all 19 SimpleEditor tests. Chrome exercised mark toggles, undo and redo,
hard breaks, paragraph splitting, list indentation, checked tasks and the
selected upload node's Enter handler. On a paragraph the upload handler
declines Enter so a later command can split the paragraph.

## Verification

Seven independent groups include 15,552 alias and modifier comparisons and
2,592 fallback-order and platform comparisons. They also cover live plugin
dispatch, plugin precedence, binding snapshots, own properties, invalid
modifiers and skipping unrelated key reads.

Five of six unchanged upstream tests pass. The sixth expects a Shift-only
key-code fallback that 1.2.3 removed. It fails on both implementations.
The [conformance fixture](../../scripts/prosemirror-keymap-conformance)
requires that exact outcome, compares Tiptap 3.35.3 controls in Chrome and
checks fresh and frozen npm and Bun installs with TypeScript 7.

## Measurements

In the [isolated benchmark](bench/results/README.md), a mix of ordinary
typing and shortcuts passing through eight extension handlers took 79.2%
less time on Node 24.22.1 and 90.6% less on Bun 1.5.0. This measures dispatch
to a handler and excludes document edits and browser rendering.

On Bun, creating an eight-binding plugin took 19.3% longer. Compiling eight
bindings took 9.5% longer and compiling 48 took 34.1% longer. These costs
occur during setup. All three cases took less time on Node.
