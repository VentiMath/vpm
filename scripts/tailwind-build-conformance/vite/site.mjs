// Executed from an isolated consumer so Vite, both adapters, the scanner
// and the stylesheet plugin resolve exactly as they do in a real install.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";
import tailwind from "vtailwindcss-vite";

writeFileSync("index.html", '<article class="prose prose-sm dark:prose-invert"><p>Guide</p></article><canvas class="aspect-video touch-none"></canvas><svg class="icon-size-6"></svg>');
writeFileSync("icons.mjs", `
  import plugin from "tailwindcss/plugin";
  export default plugin(({addUtilities}) => addUtilities({
    ".icon-size-6": { width: "24px", height: "24px" }
  }));
`);
writeFileSync("site.css", `
  @layer reset, base, theme, components, utilities;
  @import "tailwindcss/preflight.css" layer(base);
  @import "tailwindcss/theme.css" layer(theme);
  @import "tailwindcss/utilities.css" layer(utilities);
  @plugin "vtailwindcss-typography";
  @plugin "./icons.mjs";
  @custom-variant dark (&:where(.dark, .dark *));
`);
const { output } = await build({
  configFile: false,
  plugins: [tailwind()],
  logLevel: "silent",
  build: {
    write: false,
    cssMinify: false,
    rolldownOptions: { input: resolve("site.css") },
  },
});
const css = output.find((file) => file.fileName.endsWith(".css")).source.toString();
assert.match(css, /\.prose-sm\s*\{/);
assert.ok(css.includes(".dark\\:prose-invert"));
assert.match(css, /\.aspect-video\s*\{[^}]*aspect-ratio:\s*var\(--aspect-video\)/);
assert.match(css, /\.touch-none\s*\{[^}]*touch-action:\s*none/);
assert.match(css, /\.icon-size-6\s*\{[^}]*width:\s*24px/);
console.log("Installed Vite build includes prose, dark mode, canvas sizing, touch and local icons");
