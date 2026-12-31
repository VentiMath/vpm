# Keymap conformance

Pins keymap 1.2.3, keyname 2.2.8, state 1.4.4, model 1.26.0, transform 1.14.0
and view 1.46.0. The host fixture supplies Tiptap 3.35.3 and commands 1.7.3.

```sh
npm --prefix scripts/tiptap-host-conformance ci --ignore-scripts --no-audit --no-fund
npm --prefix scripts/prosemirror-keymap-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/prosemirror-keymap-conformance/run.cjs
node scripts/prosemirror-keymap-conformance/archives.cjs
VPM_EDITABLE=1 VPM_EDITING=1 node scripts/tiptap-host-conformance/pm-browser.cjs
```

On Node 24 and Bun 1.5.0, five of the six unchanged upstream tests pass.
The assertion named `tries both shifted key and base with shift modifier`
expects a Shift-only key-code fallback removed by 1.2.3. The gate requires the
same specific failure in both implementations. It rejects any other result.
The upstream tests assume a non-Apple platform. Their source and license are
checked against [the pinned hashes](upstream.json).

Seven original groups cover 18,144 alias, modifier and fallback cases across
six platforms plus plugin order, snapshot behavior, explicit own properties
and skipping key reads for plugins without a matching modifier combination.

The packed consumer check exercises three Tiptap graphs in Chrome. The control
uses upstream packages. The first candidate switches only keymap and keyname.
The second also uses VPM state, model and transform. Five trusted key presses
exercise text editing, plugin precedence and a non-US Alt shortcut.
The [editable host](../tiptap-host-conformance) separately checks the VPM view,
core and registered extensions in production and development.

Fresh and frozen npm and Bun installs verify archive contents, runtime
contracts, CJS/ESM identity and TypeScript 7 NodeNext and Bundler consumers.
[The mixed-name consumer](shared-editor.cjs) also exercises Enter precedence
with one plugin registry under Bun. The [measurements](../../packages/vprosemirror-keymap/bench/results/README.md)
retain all samples and control runs.
