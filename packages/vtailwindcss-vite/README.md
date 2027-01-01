# vtailwindcss-vite

Use Tailwind CSS 4.3.5 in a Vite 8 web app with a CSS entry, JavaScript
plugins and templates that contain utility classes.

```js
import { defineConfig } from "vite";
import tailwindcss from "vtailwindcss-vite";

export default defineConfig({ plugins: [tailwindcss()] });
```

Install Vite 8, `@tailwindcss/oxide` 4.3.5 and the Tailwind CSS 4.3.5 and
Lightning CSS 1.33.0 peers used by [vtailwindcss-node](../vtailwindcss-node).
The scanner, compiler and CSS lowering engine remain separate.
The Vite package brings in the Node adapter. For formatted articles,
register [vtailwindcss-typography](../vtailwindcss-typography) with
`@plugin "vtailwindcss-typography";` in the CSS entry. The plugin
owns the connection to Vite and the lifetime of each stylesheet.

For a 16:9 drawing surface, use `className="w-full aspect-video touch-none"`.
Tailwind 4 supplies the ratio. The legacy aspect-ratio plugin disables this
utility, leaving an unsized canvas at its browser default.

## Behavior

- CSS entries keep their own compiler and scanner per Vite environment.
  New utility candidates extend the current sheet. Changing a theme or local
  plugin invalidates the compiler. Calls for one entry run sequentially.
- The scanner respects explicit sources and `source(none)`. During development
  the Vite update hook checks for new candidates even in newly added files.
  Previously generated classes can remain until a full rebuild.
- Production optimization follows Vite's CSS minification setting by default.
  Use `{ optimize: false }` for unoptimized output or
  `{ optimize: { minify: false } }` to lower syntax without minifying.
- Plain CSS, raw and URL requests stay with Vite. This integration targets
  regular CSS files. It excludes framework-specific virtual style blocks,
  preprocessors, custom module aliases inside CSS and rebasing relative URLs
  from nested imports. See the Node adapter for plugin loading limits.

[Integration and archive checks](../../scripts/tailwind-build-conformance#vite-adapter)
· [Release measurements](bench/release) · [Repeat](bench/confirmation) · [Provenance](PROVENANCE.json)
