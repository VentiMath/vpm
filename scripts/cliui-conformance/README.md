# CLI layout acceptance

Target: @isaacs/cliui 9.0.0; application control: @isaacs/cliui 8.0.2.
App baseline: 7293da0f687f37ef506fd0e3e3daaaba41e35348. The app's glob 10.5.0
command-line program reaches this helper through jackspeak 3.4.3; current
jackspeak 4.2.3 uses the version-9 named factory.

- `contract.cjs`: 2,400 seeded current/app comparisons of wrapped columns with
  explicit/shared widths, padding, borders, ASCII, combining text and Unicode.
  ANSI hard-wrap differences and nonwrapped geometry are tested separately.
- `upstream.cjs`: 29 pinned upstream test groups, 35 assertions. Two centered
  column expectations differ deliberately; `differences.json` retains both sets
  of exact outputs. `VPM_CLIUI_CONTROL=1` verifies the unchanged target's originals.
  A minimal test adapter supplies assertion methods and the three SGR colors
  used by the fixture; it does not replace runtime layout or wrapping code.
- `callers.cjs`: 27 comparisons of unchanged current/app jackspeak help and the
  actual glob 10.5.0 CLI help at multiple terminal widths. Only cliui import
  resolution changes. No commands supplied by users are executed.
- Package tests cover lossless colored wrapping, graphemes, hyperlinks, center
  geometry, unwrapped offsets, frozen input, resizing and invalid dimensions.
- `archives.cjs`: four-package fresh/frozen npm+Bun consumers, identical CJS/ESM exports,
  `/min`, installed caller/layout/unit checks and TS7 NodeNext/Bundler consumers.

`upstream/cliui.ts` is the upstream acceptance test at commit
b33b76c344fc3e76cca1a6e8d8cf25ae09f33fc0 in isaacs/cliui, retained under the adjacent
Blue Oak license. No upstream runtime code is shipped. The hard-wrap finding is
reproducible with `regressions.cjs`; recorded outputs are in `regressions.json`.

Install fixtures with `npm ci --ignore-scripts`, then run the scripts on Node
and Bun. Native Windows caller checks run in CI; local validation is on macOS.

The integrated layout uses vstring-width, vstrip-ansi and vget-east-asian-width.
Tests retain C1/colon styles, palette/short-escape widths, modern Unicode cell
counts, and a color code embedded between a base and combining mark. Raw ANSI
is split before normalization, preventing an accent from corrupting its final m.
