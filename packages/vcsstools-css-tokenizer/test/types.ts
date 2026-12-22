import css = require("vcsstools-css-tokenizer");
const item = css.tokenizer({ css: "2px" }).nextToken();
if (item[0] === css.TokenType.Dimension) css.mutateUnit(item, item[4].unit);
// @ts-expect-error the guard must narrow the token first
css.mutateIdent(item, "name");
