import tailwindcss = require("vtailwindcss-vite");
const hooks: { name: string; enforce: "pre" }[] = tailwindcss({
  optimize: { minify: false },
});
tailwindcss();
tailwindcss({ optimize: false });
// @ts-expect-error the setting expects a boolean
tailwindcss({ optimize: { minify: 1 } });
