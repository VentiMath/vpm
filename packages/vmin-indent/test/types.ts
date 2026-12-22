import minIndent = require("vmin-indent");
const count: number = minIndent(" score");
// @ts-expect-error strings only
minIndent(null);
