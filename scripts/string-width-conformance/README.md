# String width acceptance

Target: string-width 9.0.0 at commit
3082bffe020ae22b11b7288bb831a9cf0fd82d69. The fixture pins current and app-era
controls plus Ionic utils-terminal 2.3.5. Runtime code is independently written;
the original upstream tests remain MIT-licensed under `upstream/LICENSE`.

- `upstream.cjs`: 466 original groups, including ten-million-character ASCII,
  three-million-character combining clusters and 100,000-element modifier,
  conjunct and Hangul clusters. Only imports/test registration are adapted.
  `VPM_WIDTH_CONTROL=1` verifies the same suite against the current control.
- `contract.cjs`: 36,348 mixed-script/options comparisons from all pairs of
  corpus elements and seeded longer mixtures. Includes malformed UTF-16,
  Hangul fillers, invisible prefixes, modifiers, Indic joins, ANSI and Kirat Rai.
- `callers.cjs`: 25 unchanged Ionic width/wrap/table comparisons against its
  actual string-width 4.2.3 dependency, with 116 observed width calls per variant.
  The current API intentionally changes some legacy Unicode policies; the legacy
  comparisons cover real formatting patterns, not blanket old-version parity.
- Five unit groups cover the current input/options contract, graphemes,
  C1-only controls, interleaved controls and large inputs.
- `regressions.cjs` records C1-only cases where current upstream counts hidden
  payload as visible text. No unequal outputs are benchmarked as a speed win.
- `archives.cjs`: exact three-package VPM closure, fresh/frozen npm/Bun installs,
  installed acceptance and strict TypeScript 7 consumers.

Install with `npm ci --ignore-scripts`, then run the scripts on Node and Bun.
Archive checks run on Node. The application baseline is
7293da0f687f37ef506fd0e3e3daaaba41e35348; its glob/Ionic formatting paths are the
caller focus. Repository integration and app adoption are separate stages.
