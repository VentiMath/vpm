import css = require("vcsstools-css-calc");
const value: string = css.calc("calc(1in + 1px)", {
  toCanonicalUnits: true,
  onParseError(error) {
    void error.sourceStart;
  },
});
// @ts-expect-error a serialized value is required
css.calc(1);
