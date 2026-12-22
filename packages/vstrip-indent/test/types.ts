import strip = require("vstrip-indent");
const sample: string = strip("  name");
const cleaned: string = strip.dedent(sample);
// @ts-expect-error strings only
strip(1);
