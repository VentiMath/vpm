# vmaterial-react-table

An independently written Material React Table **3.2.1** implementation for
VentiMath’s flat resource and contest tables. It uses vmui-material for rendering and the
VPM Table, fuzzy-ranking and highlighting implementations for data behavior.
No upstream Material React Table runtime is shipped.

## Supported caller

The shared DataTable and its custom toolbar can keep their existing exports and
options. Coverage includes sorting (custom comparators and undefined-last), global
fuzzy search, text/select/multi-select filters and filter modes, faceted values,
grouping and expansion, row selection/actions, pagination, column
ordering/hiding/pinning, density, fullscreen, custom cells, icons and MUI prop
callbacks. Cells render as React components, so custom cells may use hooks.
Column movement is available through menus and keyboard controls as well as drag.
`enablePagination` is an optional boolean and resolves to `true` when omitted or
`undefined`. Custom toolbars can read the resolved boolean from
`table.options.enablePagination`; `false` disables row pagination and controls.

The six-package VPM dependency closure contains this widget, React Table, Table
core, Store, match-sorter-utils and highlight-words. It has no runtime dependency
on upstream Table, React Virtual, MUI icons or date pickers. React and VPM Material/Emotion
remain peers. Verified peers are React 19.3.1, vmui-material 9.5.0,
vemotion-react 11.14.0 and vemotion-styled 11.14.1;
SSR is checked on Node 24 and Bun.

## Boundaries and differences

This is the application-used contract, not the entire upstream component library.
Nested data/header trees, editing, row dragging, column resizing, virtualization,
date/range filter editors and unlisted component exports are outside scope.
Unsupported enabled features reject explicitly where detected. See the public
declarations for the accepted options.

The markup, default icons and layout are independently designed and are not
pixel-identical to upstream. Application MUI props, theme and custom toolbar
remain in control of presentation. Resetting an empty multi-select filter removes
its state entry; upstream may retain an entry with an empty array. Both return
the same rows. Global fuzzy ranking and restoration of sorting after search match
the inspected caller behavior. Common localization labels are supported; complete
upstream locale dictionaries are not a verified contract.

## Verification

[Conformance checks](../../scripts/material-table-conformance/README.md) compare
37 resource/contest caller snapshots and real Chrome control interactions against
Material React Table 3.2.1. They retain raw results, check focus preservation,
light/dark themes, escaped server output and strict TypeScript 7 consumers.
Exact six-package archives are installed with clean and frozen npm/Bun locks on
React 19.3.1. CJS/ESM entry identity, SSR, types and browser behavior run
against those installed files.

The private caller check used the exact column factories and DataTable options
at pending VentiMath PR #421 revision `77b3abac`, with synthetic records and
presentation stubs. It does not establish app adoption or an authenticated
end-to-end check. Synthetic equivalents are retained in public CI.

[Benchmarks](bench/results/README.md) measure whole-widget server rendering with
identical peers, isolated processes, balanced order and identical-source controls.
They do not measure browser interaction latency or application performance.

Install [vmaterial-react-table 3.2.1 r5](https://github.com/VentiMath/vpm/releases/tag/vmaterial-react-table-3.2.1-r5)
as `vmaterial-react-table` with the shared vmui-material 9.5.0 r4 pins. Its five
helpers resolve through their pinned release URLs. See the
[installation recipe](../../docs/INSTALLATION.md#material-react-table).

Restored search strings are literal, so paths such as `/problems/amc` highlight
as typed. Grade ranges sort numerically even when the first row has no grade.
Shift-clicking another column retains the existing sort priority.

### VPM Material integration

Runtime imports, public types and peer dependencies use `vmui-material`,
`vemotion-react` and `vemotion-styled`. Install the shared Material release pins
from `consumer-package.json` so the application and table share theme and style
contexts. No original-name package alias is required.

The ESM declarations resolve the ESM Material theme contract, including the
app's toolbar Box props and sx callbacks. Strict consumers, SSR, grouped
selection and paired browser actions are checked against npm MRT 3.2.1 using
its original Material peer and VPM using its owned Material peer.
