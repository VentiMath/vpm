import css = require("vasamuzakjp-css-color");
const value: string | null = css.resolve("var(--theme)", {
  customProperty: { callback: (key) => "#123" },
});
const parts: string[] = css.utils.splitValue("1px solid", { delimiter: " " });
// @ts-expect-error conversion requires a CSS string
css.convert.colorToRgb(3);
