# Material icon checks

The fixture uses all 31 icon names imported in 33 source files at application
revision `bb968f17`. It compares the app's 7.2.0 icons with shared VPM
Material, 9.6.0 icons with npm Material 9.6.0, and VPM's original drawings
with VPM Material. The npm controls are test dependencies only.

## Reproduce

Use Node 24, Bun 1.5.0 and Chrome. Run from the repository root.

```sh
npm --prefix scripts/mui-system-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
npm --prefix scripts/mui-lab-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
npm --prefix scripts/mui-icons-material-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
node --test packages/vmui-icons-material/test/*.test.cjs
bun test packages/vmui-icons-material/test/*.test.cjs
for mode in production development
do
  NODE_ENV=$mode node scripts/mui-icons-material-conformance/contract.cjs
  NODE_ENV=$mode bun scripts/mui-icons-material-conformance/contract.cjs
done
node scripts/mui-icons-material-conformance/browser.cjs
node scripts/mui-material-conformance/archives.cjs --icons
```

Each server run compares 155 combinations of outer SVG attributes, classes
and accessible titles. It excludes geometry, generated CSS hashes and style
tags. Chrome checks computed colors, sizing and spacing, title visibility,
SVG refs, updates, unmount, clicks and keyboard activation on light and dark
surfaces. Every VPM path must have nonempty bounds inside its viewBox.
Set `ICON_PREVIEW` to a PNG path to inspect the VPM drawings together.

Fresh and frozen npm and Bun installs exercise the named barrel and every
direct ESM and CommonJS import, invalid subpaths, rendered titles and strict
TypeScript consumers. Bun unwraps CommonJS defaults marked `__esModule`
during a direct import. Node exposes the exports object. The ESM wrappers
accept both forms. This distinction matters in unbundled app tests.

## Application check

An isolated copy switched all 84 icon imports, plus Lab and the date pickers.
With the packed modules, typechecking and a Vite production build passed.
The output contained modules from all three VPM packages and none from the
three corresponding npm packages. All 53 focused tests passed, including
39 WAMO checks covering the season controls, 10 calendar and reminder checks
and four additional scenarios for event saving, notes, notifications and
activity. These checks used local data and stubbed persistence.

The [benchmark](../../packages/vmui-icons-material/bench/results/README.md)
uses the app's existing Material peer on both sides and times server
rendering after the modules have loaded.

At `bb968f17`, an isolated sign-in form with the platform set to iOS
rendered both Apple actions and invoked their respective mocked handlers.
Both buttons retained accessible names with a decorative SVG. This checks
the React caller, without contacting Apple or exercising a device.
