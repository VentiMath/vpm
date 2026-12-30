# vastryxdesign-cli

Explore the Astryx 0.7.36 design system offline, scaffold TSX pages and blocks,
migrate an existing interface and build a Neutral-based theme. Both the package
and its executable are named `vastryxdesign-cli`. Run the installed command from
a project with Node 24 or Bun 1.5.0.

## Start a page

```sh
vastryxdesign-cli build "contest results table"
vastryxdesign-cli template table --skeleton
vastryxdesign-cli template table src/results
vastryxdesign-cli template ButtonWithEndSlot
vastryxdesign-cli component Table Button
vastryxdesign-cli --json component Button --props
vastryxdesign-cli doctor src/results/page.tsx
```

- `build` ranks pages, blocks and components. `search` accepts keywords and a
  result limit. Ordering can differ from the upstream CLI.
- `template` lists 58 pages and 751 blocks. A name prints the example source.
  Add `--skeleton` for an outline. A destination directory receives `page.tsx`
  or `<BlockName>.tsx`. An explicit `.tsx` destination sets the filename.
  Review missing dependencies in the output. The CLI never installs packages.
- `component` and `hook` list entries or show details. Try `docs color overview`,
  `docs tokens/tokens-spacing` or `theme` to read a guide.
- `doctor` inspects package.json and recognized static imports in the files you
  name. It checks aliases and public re-exports. It skips type-only and dynamic
  imports and reads declared versions without resolving a lockfile.

## Upgrade a project

```sh
vastryxdesign-cli upgrade --list
vastryxdesign-cli upgrade --from 0.1.2 --path src
vastryxdesign-cli upgrade --from 0.1.2 --path src --apply
```

Start from a clean working tree. Review the preview, apply the changes and check
the diff. `--codemod <name>` selects a rule and `--skip-codemod <names...>`
excludes rules. The default source directory is `src`. Starting versions from
0.1.2 through 0.7.36 select the relevant steps.

| Rule | Source change |
| --- | --- |
| `migrate-table-tableprops-to-direct-props` | Lift literal `Table` attributes from `tableProps`. |
| `rename-avatar-size-scale` | Convert the four legacy Avatar sizes to `sm`, `md`, `lg` and `xl`. |
| `migrate-deprecated-theme-surface` | Update checkbox and radio indicator selectors in CSS. |
| `migrate-field-input-styling` | Move `className`, `style` and `xstyle` to the control props on `TextInput` and `TextArea`. |

These four rules cover the changes observed in VentiMath's 0.1.2 upgrade. The
upstream tool considered 38 rules. Use it for migrations outside this set,
agent-file updates, project initialization and integrations. The preview reports
ambiguous table props and styling collisions. Resolve them before using `--apply`.
The CLI checks all planned edits, stages the files and attempts rollback on write
failure. Review dynamic props and wrapper components separately.

## Build a theme

Use a trusted project with `@astryxdesign/core` and
`@astryxdesign/theme-neutral` installed. The verified versions are 0.7.36.

```sh
vastryxdesign-cli theme add neutral
vastryxdesign-cli theme template src/venti.ts --name venti
vastryxdesign-cli theme build src/venti.ts --out src/generated/theme.css
vastryxdesign-cli theme build src/venti.ts --out src/generated/theme.css --check
```

`theme add neutral` creates `src/astryx-themes.js` with the built theme, CSS
and font imports. `theme list` reports the registration and `theme use neutral`
selects it. Registration is optional for custom builds. The editable theme
template starts with a 13px type scale, Geist and compact spacing. Supply Geist
in the app. Import the resulting CSS and the named `ventiTheme` export from
`src/generated/venti.js`. The other three files declare the CSS module,
theme and inherited variants for TypeScript.

A source file declares one exported `defineTheme` call with literal options
and optional `extends: neutralTheme`. The compiler reads the syntax tree and
uses the project's installed Astryx theme API. It never evaluates the source
module. Computed themes, custom icons and other base packages are outside
this workflow. `--check` exits unsuccessfully for missing or stale outputs
without writing. Generated files carry an ownership header.

## API and file handling

```js
import { query, execute } from "vastryxdesign-cli";
const suggestions = query("search", ["table"], { limit: 5 });
const preview = execute("upgrade", [], { from: "0.1.2" });
```

`query` remains read-only and returns outlines for named templates. `execute`
accepts command arguments and named options including `cwd`. The CLI's `--json`
returns versioned records. Writes stay within the nearest package root and
reject symlinks. Existing TSX templates require explicit `--overwrite`.
Theme generation protects unrelated files. Review changes before regenerating
a file that still carries its ownership header.

The CLI implementation is independent. Its [reference data](../../scripts/astryx-cli-conformance)
includes licensed Astryx documentation and TSX examples. The command treats
the examples as data and preserves their attribution in generated files.

[Notice](NOTICE.md) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
