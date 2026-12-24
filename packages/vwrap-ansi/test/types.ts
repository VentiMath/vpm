import wrap = require("vwrap-ansi");
const options: wrap.Options = { wordWrap: false };
const message: string = wrap("abc", 2, options);
void message;
// @ts-expect-error missing column limit
wrap("test");
