# vmui-icons-material

Thirty-one independently drawn SVG icons for the VentiMath interface. The package
targets the icon imports used with Material Icons 7.2.0 and 9.6.0. Each glyph
is a 24-unit silhouette that uses the shared Material theme. The shapes
intentionally differ from the upstream artwork.

Use React 19.3 and the application's existing [vmui-material](../vmui-material)
9.5 or later in the 9.x series. The package declares both as peers.

```tsx
import ChevronLeft from "vmui-icons-material/ChevronLeft";
import { CheckCircle, Share } from "vmui-icons-material";

<button aria-label="Previous season">
  <ChevronLeft fontSize="small" />
</button>
<CheckCircle color="primary" titleAccess="Confirmed" />
<Share sx={{ marginInlineStart: 1 }} />
```

Use a direct subpath to load one drawing. Named exports share the same
component instances. The root exports the `SvgIconComponent` type. The
Material `SvgIcon` host supplies refs, theme colors, `sx`, size and
`titleAccess`. Decorative icons are hidden from assistive technology.
Give icon-only buttons an accessible name. A development build provides
identifiers such as `ChevronLeftIcon` for tests.

## Included icons

`AccountCircle`, `Apple`, `ArrowBack`, `ArrowForward`, `AutoAwesome`, `Check`,
`CheckCircle`, `ChevronLeft`, `ChevronRight`, `Close`, `CloseRounded`,
`ContentCopy`, `Description`, `Edit`, `EmojiEvents`, `ExpandLess`,
`ExpandMore`, `Flag`, `Groups`, `Leaderboard`, `Lock`,
`LockOpen`, `LockOutlined`, `MenuBook`, `OpenInNew`, `Person`,
`Print`, `Quiz`, `Share`, `Videocam`, `Visibility`.

Only these subpaths are exported. For additional icons, add an original
drawing and verify the caller against the [comparison suite](../../scripts/mui-icons-material-conformance).
The [server-rendering results](bench/results/README.md) show no consistent
timing difference across the measured cases.
