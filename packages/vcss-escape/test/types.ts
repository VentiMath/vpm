import escape = require("vcss-escape");
import pure = require("vcss-escape/pure");
const id: string = escape(pure(123));
// @ts-expect-error an argument is required
escape();
