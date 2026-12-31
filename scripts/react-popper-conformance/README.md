# Navigation popover conformance

Control: **react-popper 2.3.0** with **@popperjs/core 2.11.8**, on **React 19.3.1**. The archived wrapper's peer range predates React 19, so its comparison fixture uses `--legacy-peer-deps`; the VPM consumer declares and tests the current React peer directly.

The actual callers are `FuseNavHorizontalGroup` and `FuseNavHorizontalCollapse`: render-prop `Manager`, `Reference`, `Popper`, root portals, conditional children and explicit LTR/RTL placements. No `usePopper`, custom modifier engine or synchronous `forceUpdate` caller is included in this scope.

- `run.cjs`: 24 SSR comparisons covering explicit side/alignment placements and absolute/fixed strategies.
- Package tests: configuration errors, SSR without DOM, ref contract, unsupported custom callbacks, explicit placement limits and closed-menu side effects.
- `browser.cjs`: 96 ordinary placement comparisons across two viewport widths, both directions and viewport edges. Extra scrolled/scaled containers, offsets and arrows, focus/selection preservation and repeated open/close cycles are checked. VPM also checks latest-measurement wins, one first-update callback, observer cleanup and React 19 callback-ref cleanup.
- The scaled-container case explicitly asserts the upstream clipped menu and VPM's visible flipped menu rather than normalizing away the difference.
- Development StrictMode has a separate upstream failure assertion: its initial menu remains at `(0, 0)`. VPM must produce `(100, 170)` for that reference. The development matrix then compares VPM StrictMode with the ordinary upstream control; the upstream failure is retained, not hidden.
- TypeScript 7 checks strict ESM/CommonJS and bundler consumers. It assigns the render-prop refs directly to div refs, matching JSX. Generic createElement props alone missed a type error here.
- `archives.cjs` packs all five VPM packages in dependency order, pins internal archive paths and verifies clean/frozen npm/Bun consumers, Node/Bun SSR, types and exact wrapper bytes. Neither upstream Popper nor `warning` is installed.

```sh
npm --prefix scripts/react-popper-conformance ci --ignore-scripts --legacy-peer-deps
node --test packages/vreact-popper/test/navigation.test.cjs
bun test packages/vreact-popper/test/navigation.test.cjs
node scripts/react-popper-conformance/run.cjs
bun scripts/react-popper-conformance/run.cjs
node scripts/react-popper-conformance/types.cjs
node scripts/react-popper-conformance/browser.cjs
VPM_REACT_MODE=development node scripts/react-popper-conformance/browser.cjs
node scripts/react-popper-conformance/archives.cjs
```

The [balanced isolated benchmark](../../packages/vreact-popper/bench/results/README.md) measures open/closed navigation SSR with the same React version. It does not measure browser layout/frame rate. Public upstream declarations informed the API boundary; the wrapper runtime is independently written, and existing VPM geometry is reused. Application adoption and releases are separate.

The browser fixture uses explicit 16-pixel scrollbars at both viewport widths. In the right-edge case, upstream tethering extends into the scrollbar; VPM is asserted to remain within the scrollport with its arrow still attached. Both outputs are checked explicitly, alongside the scaled clipping case, rather than relying on platform overlay-scrollbar defaults.

## Application trial

On December 31, a separate copy of VentiMath at `50252a12` installed the packed wrapper and `vreact-fast-compare` with the existing VPM Floating DOM pin. The only source changes switched two navigation imports and replaced the group's `PopperJS.Placement` with the exported `Placement` type. Bun 1.5.0 resolved 775 lockfile records, down from 777. The new lock removed `react-popper`, `@popperjs/core`, `react-fast-compare` and `warning`. Both VPM packages were added. A clean frozen install and the app typecheck passed.

Chrome rendered the original horizontal group and collapse components with synthetic menu items. The test hovered, closed and reopened a top-level group, nested group and collapse in both directions. In all 12 observations the placement, rounded anchor offsets, width and height matched the control. This isolated check used the actual portals, hover delay and Grow transition. It did not exercise a signed-in session.

The repository browser test also changes the requested side between opens. It checks for stale geometry immediately after mounting the new child and for a single first-update callback after measurement. This failed on the previous VPM implementation.

## Release checks

Pack a committed revision with `scripts/pack-app-release.cjs --family vreact-popper`.
The wrapper pins the comparison helper to the same release and Floating DOM to
Material r4. The installed consumer checks the dependency URLs, shared module
identity, CommonJS and ESM entry points, eight open and closed menu renders per
runtime and strict TypeScript consumers. Chrome uses the installed files for
production with npm and development with Bun. It checks the bundle input paths
so a workspace alias cannot stand in for a missing release file.

Before publication the Bun check extracts the staged archives beside a frozen
install of the public peers and Floating UI. Run `scripts/check-app-release.cjs`
with `--published` on the same directory to check all public bytes and
fresh and frozen installs from the single direct URL with both managers.
