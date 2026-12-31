# Editor host checks

Use Node 24, Bun 1.5.0 and Chrome. From this folder, install the fixture with
`npm ci --ignore-scripts` and run `node pm-browser.cjs` and `node archives.cjs`.

The Chrome comparison substitutes the full PM namespace, including imports
made inside core and StarterKit. It exercises a real editable view, a gap
between rules, nested lists, bold, undo, redo and teardown. The build checks
that no upstream cursor implementation slipped into the candidate.

The archive test packs the workspace files and pinned controls locally. It
runs offline with fresh and locked installs, strict TypeScript in both
resolution modes and separate processes for ESM and CommonJS. npm gets an
explicit file binding for the peer name. Bun uses the same override as the
application trial. No npm registration of unpublished VPM names is required.

Run the package probes separately under Node and Bun. Checks that register a
gap selection run in their own process because the upstream control also
registers that selection. Benchmarks use the pinned 3.35.3 controls in
`../tiptap-marks-conformance/current` and the repository's process harness.

## React lifecycle

Also run `node react-browser.cjs`. The synthetic editor exercises React
Strict Mode in both builds. It checks a selection-driven toolbar, replacing a
callback without resetting the view, undo, React context in an upload node,
persistent input state, node selection, late completion and teardown. The
VPM-only first-frame check covers toolbar groups that remove themselves if
they have no buttons when their first animation frame runs.

The archive checks include both packages and all three hosts (React, React
DOM and Tiptap core). The consumer exercises command augmentation through
`vtiptap-react`. The React benchmark uses this folder's lockfile for both
sides and measures mounted React updates with vjsdom. It holds the editor
engine constant, including the original PM host, to isolate the React work.

## Integrated release

Pack a committed source revision and run both stages from the repository root.

```sh
node scripts/pack-app-release.cjs --family vtiptap-react --ref HEAD --tag vtiptap-react-3.35.3-r2 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
# After publication
node scripts/check-app-release.cjs "$OUT" --published
```

The 16 archives include the two direct packages, Core and the PM dependencies.
The release gate checks npm with local overrides. For unpublished Bun installs,
it substitutes local dependency locations for nested URLs, validates all other
files against the manifest and checks the staged package metadata. The public
gate compares every download byte and installs the unmodified public URLs.
Both stages exercise fresh installs, locked reinstalls, Node, Bun, strict
declarations and Chrome. Keep StarterKit r2 and the existing list correction.

## Published vtiptap-react-3.35.3 host

Use the tagged checkout for these original release checks. Its manifest
preserves the original upstream Core and PM pins.

```sh
node scripts/pack-app-release.cjs --family vtiptap-react --ref HEAD --tag vtiptap-react-3.35.3 --out "$OUT"
node scripts/check-app-release.cjs "$OUT"
```

The host archives pin the two cursor plugins to their URLs in this release.
The PM host keeps nine exact ProseMirror versions. React 19.3.1 and Tiptap
Core 3.35.3 stay shared. The fixture pairs them with StarterKit 3.35.3 r2.

Before publication Bun follows nested URLs even with local overrides.
The staging check substitutes only the two cursor locations in PM metadata,
uses the local cursor archives and verifies the remaining file hashes. npm
installs the original archives with local overrides. Both run fresh and locked
installs, strict type checks, runtime identity checks and Chrome comparisons.

After publication run `node scripts/check-app-release.cjs "$OUT" --published`.
This checks every public asset byte and installs the public URLs without
staging. Bun uses the consumer manifest's PM override. npm binds the PM peer
name directly to the same archive. Both probes check that the host and its
peer expose the same selection, model, transform, view and gap cursor classes.

## Editable editor candidates

Use the pinned host and DOM fixtures from the repository root.

```sh
npm --prefix scripts/tiptap-host-conformance ci --ignore-scripts
npm --prefix scripts/prosemirror-view-conformance ci --ignore-scripts
node --test packages/vprosemirror-view/test/*.test.cjs packages/vtiptap-core/test/*.test.cjs
bun test packages/vprosemirror-view/test/ packages/vtiptap-core/test/
VPM_EDITABLE=1 node scripts/tiptap-host-conformance/pm-browser.cjs
VPM_EDITABLE=1 node scripts/tiptap-host-conformance/react-browser.cjs
```

The browser switch replaces the core, view and StarterKit together. The comparison rejects a second ProseMirror model or state and checks for upstream core or view modules in the candidate bundle. Without the switch, the workspace checks upstream Core with the candidate PM runtime. The published host has its own archive gate.

The [core fixture](core-fixture.cjs) loads the same VPM extensions into
both cores. The control uses the pinned upstream PM runtime and the
candidate uses vtiptap-pm with its actual dependencies. The benchmark
measures each integrated stack with the same DOM fixture.

## Shared editor state

With the host and StarterKit fixtures installed, run these checks from the repository root.

```sh
VPM_EDITING=1 node scripts/tiptap-marks-conformance/starter-kit-browser.cjs
VPM_EDITING=1 VPM_EDITABLE=1 node scripts/tiptap-host-conformance/pm-browser.cjs
VPM_EDITING=1 VPM_EDITABLE=1 node scripts/tiptap-host-conformance/react-browser.cjs
```

The shared editing graph uses VPM State 1.4.4 and History 1.5.3 for both
CommonJS and ESM imports. The bundle must contain each state module exactly
once. Gap cursor deserialization uses the same selection registry as the view.
After a silent load the undo stack starts empty. A range survives undo and
redo, while a later cursor move makes redo return to the edited text.

## Editor shortcuts

The shared editing graph also resolves keymap 1.2.3 and keyname 2.2.8 to
one VPM runtime each. The PM browser check compares document HTML and
selection after each of nine real key presses covering bold, undo, redo,
italic, a hard break, paragraph splitting, Backspace and list indentation
in both directions. The React host and StarterKit checks use the same graph.

## VPM editor integration

The integrated PM host has ten entry points backed by 13 VPM dependency packages.
Use the same VPM host for the application and the existing `@tiptap/pm`
peer. The model, transform and state modules use their own VPM names
throughout. No per-module aliases or TypeScript paths are required.
The [archive gate](archives.cjs) checks the published file lists, selection
identity, fresh and frozen npm and Bun installs, and rejects upstream
ProseMirror records including tables. The [keyboard test](../prosemirror-keymap-conformance/shared-editor.cjs)
checks handled Enter and paragraph splitting.

An isolated VentiMath trial on Bun 1.5.0 paired this PM host with
VPM Core. The source tree and tsconfig stayed unchanged. SimpleEditor has
no table extension and the VPM declarations have no table imports. The
trial passed the site typecheck and all 19 editor tests. The original
release still needs tables for the declarations in upstream Core.

The application uses vtiptap-react, which imports the Core peer. In the Bun
trial, remove the direct upstream Core dependency, resolve `@tiptap/core`
to the vtiptap-core archive via an override, and bind both PM names to the
new vtiptap-pm archive. Installing a second direct Core copy is unnecessary.
The isolated trial removed 13 distinct upstream names and added 12 VPM
names. The lockfile went from 777 to 776 records. The archive test checks
constructor identity through React and Core across both module formats.
No application or published archive is changed by these tests.

## Schema and history storage

The editable comparison requires one copy each of vorderedmap 2.1.1 and
vrope-sequence 1.3.4 in the bundle. [Schema order](schema-order.cjs)
compares the node and mark names, their compiled specs, the default block
and the ordering of marks after a JSON round trip. [History](history-stack.cjs)
compares 352 document text and selection snapshots with explicit transaction
times. It covers grouped typing, 145 separate edits, 100 undos and redos,
and a new edit that discards the pending redo.

The isolated SimpleEditor trial also ran these checks with the application's
actual extensions. The candidate preserved the order of 15 nodes and nine
marks. Its Bun lockfile contained only the VPM versions of both helpers.
Use the VPM archives through Model and History in that trial. No additional
aliases for the two helpers were needed.
