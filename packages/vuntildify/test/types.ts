import expand = require("vuntildify");
const dir: string = expand("~/build");
// @ts-expect-error accepts only strings
expand(null);
