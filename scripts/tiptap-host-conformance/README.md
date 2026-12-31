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

## Coordinated release

From the repository root, with an empty output directory and a committed
source revision, run the following checks.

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
