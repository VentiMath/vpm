# vtailwindcss-typography

Prose utilities for VentiMath's Help Center guides and documentation.
This independent plugin targets the typography used with Tailwind CSS 4.3.5
and the behavior of `@tailwindcss/typography` 0.5.20.

In the application stylesheet, keep the existing theme, utilities, dark
variant and font-size overrides. Replace the typography plugin directive
with this one.

```css
@plugin "vtailwindcss-typography";
```

```html
<article class="prose prose-sm dark:prose-invert">
  <h2>Team results</h2>
  <p>Use the filters to choose a round.</p>
  <div class="not-prose"><button>Filter</button></div>
</article>
```

- `prose` sets a 65ch reading measure. The Help Center uses Tailwind's
  `max-w-none` to remove that limit. The site's 13px root prose override
  still applies. A documentation layout can instead set `max-w-6xl` on the
  same element to use the theme’s 72rem container.
- `prose-sm` adjusts heading, text, list, media, code and table metrics.
  `prose-invert` switches the color roles. Tailwind handles the site's
  class-based `dark:` variant.
- `not-prose` excludes the marked element and its descendants from prose
  selectors. Ordinary CSS inheritance still applies.

Tailwind supplies the gray palette and the plugin host. The plugin has
no runtime dependencies. Its fixed selectors are grouped by style with
pseudo-elements outside the exclusion, so registration needs no dynamic
selector parser or configuration merger. Inline code, keyboard shortcuts,
quotes and ordered lists are covered. The keyboard shadow uses a color mix
with Tailwind 4 colors, and dividers have an explicit pixel width.

Only the two sizes, default palette and inversion used by the site are
supported. Additional modifiers, element variants, custom plugin options,
custom typography presets and Tailwind 3 are outside scope.

See [checks](../../scripts/tailwindcss-typography-conformance),
[measurements](bench/results/README.md) and [provenance](PROVENANCE.json).
