# Terminal stripping acceptance

Current control: strip-ansi 7.2.0 at 38ff9f2282540422031ed523f0060c7bb575e20f,
with ansi-regex 6.6.0 pinned by this fixture's lockfile. App control: strip-ansi
6.0.1, used by Ionic utils-terminal 2.3.5. Application baseline:
7293da0f687f37ef506fd0e3e3daaaba41e35348. Controls are test-only; the runtime has
no dependencies and includes no copied upstream implementation.

- `contract.cjs`: 80,209 comparisons covering exhaustive pairs of bytes after
  ESC, structured CSI/control-string forms, seeded mixtures and app SGR colors.
  Every input also checks lossless segmentation and equivalence to stripping.
  Recognizer tests prepend a harmless reset to engage the upstream recognizer:
  its fast path otherwise overlooks C1-only control strings. This adaptation is
  explicit, and the unadapted discrepancy is tested in `regressions.cjs`.
- `upstream.cjs`: all eight tests in the pinned upstream `test.js`,
  unchanged except their imports are replaced by a small AVA assertion adapter.
  `VPM_STRIP_ANSI_CONTROL=1` runs them against upstream. The retained source is
  MIT-licensed under the adjacent upstream LICENSE.
- `callers.cjs`: 60 unchanged Ionic strip/width/wrap/table comparisons against
  both app and current controls. Each variant observes 143 actual calls through
  three strip imports. The Ionic, string-width and wrap-ansi bodies are unchanged;
  only their strip dependency is injected through a test loader.
- Ten package tests cover current type errors, C1-only strings, malformed and
  cancelled controls, repeated calls, long inputs, palette/short-escape text
  preservation, plain Unicode/whitespace and complete/cancelled/nested OSC 8 fast paths.
- `regressions-node.json` and `regressions-bun.json` record upstream/native/VPM
  results for six concrete cases. They distinguish upstream's C1 fast-path bug
  from runtime-native differences; neither is inferred from benchmark timings.
- `archives.cjs`: fresh/frozen dependency-free npm+Bun installs, CJS/ESM identity,
  installed comparisons/callers/tests and strict TS7 NodeNext/Bundler consumers.

Run `npm ci --ignore-scripts` here, then these scripts with Node and Bun. Archive
checks run with Node. The visaacs-cliui helper now uses this scanner and
vstring-width; its own layout, caller and archive checks cover that integration.
