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
