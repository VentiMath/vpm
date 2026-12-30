# vlucide-react

Original line icons for reading, contest tools and Campus Quest. The package
covers [100 import names](../../scripts/lucide-react-conformance/names.cjs)
used by VentiMath and its neutral theme, with 94 drawings. React 19.3 is the only peer.

```tsx
import { ChevronLeftIcon, Circle, Star } from "vlucide-react";

<button aria-label="Previous section">
  <ChevronLeftIcon size="1em" aria-hidden />
</button>

<Circle size={16} color={ink} fill={ink} />
<Star size={14} className="cq-star" fill="currentColor" />
```

Use named imports. The ESM entry lets a bundler keep just the drawings
it uses. Each `Icon` alias refers to the same component as the shorter
name. The package exports the types `LucideProps` and `LucideIcon`.

## Including the neutral theme

VentiMath uses 79 names directly. The 30 Astryx neutral theme slots add
20 names. The earlier `LogIn` import remains available. `Globe2` shares
its drawing with `Earth`.
Keep direct imports under `vlucide-react`. To use one implementation in
Vite, map the neutral theme's bare `lucide-react` import to the installed
VPM module. Use an absolute path so a linked theme can resolve it.

```ts
import { fileURLToPath } from "node:url";

const lineIconAlias = {
  find: /^lucide-react$/,
  replacement: fileURLToPath(import.meta.resolve("vlucide-react")),
};
```

Add this entry to `resolve.alias` only after checking for other consumers
that need more icons. The alias controls the bundle. It does not change
what a package manager installs transitively.

## Behavior

- The default SVG has a 24-unit viewBox, rounded joins, a two-unit stroke
  in the current text color and a transparent interior. Use `size` for both
  dimensions or override `width` and `height` individually. Standard SVG
  props, refs, event handlers and children go to the SVG root.
- For `absoluteStrokeWidth`, the displayed numeric width determines the
  stroke scale. Relative dimensions such as `1em` keep the supplied stroke
  width. This avoids a nonfinite attribute with the 1.24.0 behavior.
- Decorative icons are hidden from assistive technology by default. For
  icon-only controls, put the accessible name on the button. For a standalone
  image, supply `role="img"` and an accessible name. A direct SVG `title`
  or `desc` child also prevents automatic hiding. Explicit `aria-hidden`
  takes precedence.
- Built-in class names follow the 1.94.0 interface. The app's older names
  `CircleHelp`, `FilePlus2`, `HistoryIcon`, `PersonStanding` and `Trash2`
  remain available. The drawings have their own geometry.

The full Lucide catalog, dynamic loaders, icon factories and provider APIs
are outside this scope. The separate Fuse SVG sprite stays independent.

See the [application and browser checks](../../scripts/lucide-react-conformance)
and [server rendering measurements](bench/results/README.md).
