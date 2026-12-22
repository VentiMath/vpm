# vkleur

Terminal styling for Capacitor 8.2.0 and prompts 2.4.2. Independent implementation targeting kleur 4.1.5, with prompt output checked against 3.0.3.

```js
import kleur from "vkleur"
const strong = kleur.bold
console.log(kleur.yellow("Missing " + strong("build/index.html")))
console.log(kleur.cyan().underline("android"))
```

Each color works as a detached function. A call without a value starts a chain. Further styles accumulate on that chain, so start another chain for an independent style. The formatter restores an outer style after the corresponding closing sequence inside the text. It leaves other embedded control sequences intact.

`kleur.enabled` controls the main entry. The standalone functions in `vkleur/colors` use their own `$.enabled`. Both read the terminal environment on import, including `NO_COLOR`, `NODE_DISABLE_COLORS`, `FORCE_COLOR` and `TERM`. Missing terminal information becomes a boolean false. The package does not write to a terminal or sanitize arbitrary input.

[Caller checks](../../scripts/env-paths-conformance#capacitor-terminal-colors) cover Capacitor's real web directory checks, log levels and synthetic prompts. [Benchmarks](bench/results) time the formatting operations without terminal I/O.

On the recorded runs, platform highlighting and varying missing-build messages took less time on both runtimes. The disabled log and nested warning cases took more time on Node, and the isolated asset path took more time on Bun. These nanosecond timings do not measure end-to-end sync time.
